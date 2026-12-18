import { createHash, randomBytes } from 'node:crypto';
import { AuthorizationService } from '@nestjs/authorization';
import { Inject, Injectable, Logger } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { Transactional } from '@nestjs-cls/transactional';
import { organizationsConfig } from '../config/organizations.config.js';
import type { Page, PageParams } from '../database/page.js';
import {
  ImageStorageService,
  type SavedImageKey,
} from '../storage/image-storage.service.js';
import {
  type NewUser,
  normalizeEmail,
  personLabel,
  type UserAccount,
  UsersService,
} from '../users/users.service.js';
import { OrganizationInvitationMailer } from './organization-invitation.mailer.js';
import { OrganizationMembershipMailer } from './organization-membership.mailer.js';
import {
  type InvitationPreview,
  type InvitationWithInviter,
  OrganizationInvitationsRepository,
} from './organization-invitations.repository.js';
import {
  AlreadyMemberError,
  AlreadyOwnerError,
  EmailDeliveryFailedError,
  InvalidInvitationTokenError,
  InvitationEmailMismatchError,
  InvitationNotFoundError,
  LastOwnerError,
  MemberNotFoundError,
  OrganizationNotFoundError,
  SoleOwnerError,
} from './organizations.errors.js';
import {
  invitationRolesOf,
  OrganizationsPolicy,
} from './organizations.policy.js';
import {
  type Member,
  type MemberOrganization,
  type MemberPageParams,
  OrganizationsRepository,
} from './organizations.repository.js';
import {
  INVITATION_ROLES,
  type Invitation,
  type InvitationRole,
  type OrganizationRole,
} from './organizations.table.js';

const DAY_MS = 24 * 60 * 60 * 1000;

/** An organization named in what the deletion of an account does. */
export interface NamedOrganization {
  id: string;
  name: string;
}

/** An organization deleted with an account, for what follows the commit. */
export interface DeletedOrganization {
  name: string;
  /** The key of its logo: its file is the caller's to delete. */
  logoKey: string | null;
}

/** What deleting an account would do to its organizations. */
export interface AccountDeletionPreview {
  /** Where it is the only owner, with other members: they block it. */
  blocking: NamedOrganization[];
  /** Where it is the only member: they are deleted with it. */
  toDelete: NamedOrganization[];
}

// The account is the only owner of an organization with other members: it
// would be left without an owner.
const blocksDeletion = (organization: MemberOrganization) =>
  organization.role === 'owner' &&
  organization.ownerCount === 1 &&
  organization.memberCount > 1;

// The account is the only member: the organization goes with it.
const goesWithDeletion = (organization: MemberOrganization) =>
  organization.memberCount === 1;

const named = ({ id, name }: MemberOrganization): NamedOrganization => ({
  id,
  name,
});

// Only the hash is stored: a leaked table lets no one accept an invitation.
const hashToken = (token: string) =>
  createHash('sha256').update(token).digest('hex');

// Every method takes the caller first, and finds the organization through
// their membership: one they are not a member of is not found (404), before
// any check of their role (403).
@Injectable()
export class OrganizationsService {
  private readonly logger = new Logger(OrganizationsService.name);

  constructor(
    private readonly users: UsersService,
    private readonly organizations: OrganizationsRepository,
    private readonly invitations: OrganizationInvitationsRepository,
    private readonly authorization: AuthorizationService,
    private readonly invitationMailer: OrganizationInvitationMailer,
    private readonly membershipMailer: OrganizationMembershipMailer,
    private readonly images: ImageStorageService,
    @Inject(organizationsConfig.KEY)
    private readonly config: ConfigType<typeof organizationsConfig>,
  ) {}

  /**
   * The sign-up: the account, its organization and the owner membership, all
   * or none. Rejects with `EmailAlreadyRegisteredError` when the email is taken.
   */
  @Transactional()
  async createWithOwner(
    owner: NewUser,
    name: string,
  ): Promise<{ owner: UserAccount; organization: MemberOrganization }> {
    const user = await this.users.create(owner);
    return { owner: user, organization: await this.create(user, name) };
  }

  /** A new organization, with `user` as its owner: both or none. */
  @Transactional()
  async create(user: UserAccount, name: string): Promise<MemberOrganization> {
    const organization = await this.organizations.create(name);
    await this.organizations.addMember(organization.id, user.id, 'owner');
    // In this transaction, the owner is its only member.
    return { ...organization, role: 'owner', memberCount: 1, ownerCount: 1 };
  }

  list(user: UserAccount, page: PageParams): Promise<Page<MemberOrganization>> {
    return this.organizations.findPageForMember(user.id, page);
  }

  async findOne(
    user: UserAccount,
    organizationId: string,
  ): Promise<MemberOrganization> {
    const organization = await this.organizations.findForMember(
      organizationId,
      user.id,
    );
    if (!organization) throw new OrganizationNotFoundError();
    return organization;
  }

  /**
   * The membership of `userId` in the organization, for this service and for
   * the features whose data belongs to an organization. Rejects with
   * `OrganizationNotFoundError` when they are not a member: whether the
   * organization exists is not revealed.
   */
  async membership(userId: string, organizationId: string): Promise<Member> {
    const membership = await this.organizations.findMember(
      organizationId,
      userId,
    );
    if (!membership) throw new OrganizationNotFoundError();
    return membership;
  }

  @Transactional()
  async rename(
    user: UserAccount,
    organizationId: string,
    name: string,
  ): Promise<MemberOrganization> {
    const membership = await this.lockedMembership(user, organizationId);
    await this.authorization.authorize(
      OrganizationsPolicy,
      'rename',
      user,
      membership,
    );
    await this.organizations.rename(organizationId, name);
    // Locked: the organization the membership was found in is still there.
    return (await this.organizations.findForMember(organizationId, user.id))!;
  }

  /**
   * Stores `image` as the logo of the organization, in place of the one it
   * had, whose file is deleted: for an owner or an admin. Who may is checked
   * before the image reaches the bucket, and again with the organization
   * locked. Throws `InvalidImageError` for a file that is no JPEG, PNG or
   * WebP.
   */
  async setLogo(
    user: UserAccount,
    organizationId: string,
    image: Buffer,
  ): Promise<MemberOrganization> {
    await this.authorizeLogo(user, organizationId);
    return this.images.replace('logo', image, (key) =>
      this.writeLogoKey(user, organizationId, key),
    );
  }

  /** Takes the logo away, if any, and deletes its file. */
  async removeLogo(
    user: UserAccount,
    organizationId: string,
  ): Promise<MemberOrganization> {
    await this.authorizeLogo(user, organizationId);
    return this.images.remove((key) =>
      this.writeLogoKey(user, organizationId, key),
    );
  }

  async listMembers(
    user: UserAccount,
    organizationId: string,
    page: MemberPageParams,
  ): Promise<Page<Member>> {
    await this.membership(user.id, organizationId);
    return this.organizations.findMemberPage(organizationId, page);
  }

  @Transactional()
  async changeMemberRole(
    user: UserAccount,
    organizationId: string,
    userId: string,
    role: OrganizationRole,
  ): Promise<Member> {
    const membership = await this.lockedMembership(user, organizationId);
    await this.authorization.authorize(
      OrganizationsPolicy,
      'changeMemberRole',
      user,
      membership,
    );
    const member = await this.member(organizationId, userId);
    if (role !== 'owner') await this.keepAnotherOwner(organizationId, member);
    // A guard: only a write outside this service (a user row deleted straight
    // in the database, cascading) drops a membership without the lock.
    if (!(await this.organizations.setRole(organizationId, userId, role))) {
      throw new MemberNotFoundError();
    }
    await this.revokeInvitationsSentBy(organizationId, userId, role);
    return { ...member, role };
  }

  /** Removes the member, and mails them so once that is committed. */
  async removeMember(
    user: UserAccount,
    organizationId: string,
    userId: string,
  ): Promise<void> {
    const { email, organizationName } = await this.writeRemoval(
      user,
      organizationId,
      userId,
    );
    await this.notify(
      () =>
        this.membershipMailer.sendMemberRemoved({
          to: email,
          organizationName,
          removedBy: personLabel(user),
        }),
      'Could not mail a member that they were removed',
      { organizationId, userId },
    );
  }

  /**
   * Passes the caller's ownership to `userId`, another member who is not an
   * owner: they become an owner and the caller an admin, at once; the other
   * owners stay. Mails the new owner once that is committed. Resolves the
   * organization with the caller's new role.
   */
  async transferOwnership(
    user: UserAccount,
    organizationId: string,
    userId: string,
  ): Promise<MemberOrganization> {
    const { organization, newOwnerEmail } = await this.writeTransfer(
      user,
      organizationId,
      userId,
    );
    await this.notify(
      () =>
        this.membershipMailer.sendOwnershipTransferred({
          to: newOwnerEmail,
          organizationId,
          organizationName: organization.name,
          transferredBy: personLabel(user),
        }),
      'Could not mail the new owner of an organization',
      { organizationId, userId },
    );
    return organization;
  }

  /**
   * Deletes the organization for good, with its members, tasks and
   * invitations, then the file of its logo. A change waiting on the lock then
   * finds it gone: 404.
   */
  async delete(user: UserAccount, organizationId: string): Promise<void> {
    const logoKey = await this.writeOrganizationDeletion(user, organizationId);
    await this.images.discard([logoKey]);
  }

  // The part of `delete` that writes, in a transaction that ends before the
  // file of the logo is deleted. Resolves the key of the logo.
  @Transactional()
  private async writeOrganizationDeletion(
    user: UserAccount,
    organizationId: string,
  ): Promise<string | null> {
    const { membership } = await this.lockedOrganization(user, organizationId);
    await this.authorization.authorize(
      OrganizationsPolicy,
      'delete',
      user,
      membership,
    );
    // The invitations first, while the lock still lets a member be added: an
    // acceptance that holds one of them finishes, and is not deadlocked by
    // the cascade, which would lock the organization against it.
    await this.invitations.deleteAllOf(organizationId);
    // Locked: the organization the membership was found in is still there.
    const deleted = (await this.organizations.delete(organizationId))!;
    return deleted.logoKey;
  }

  /** Any member leaves, unless they are its last owner. */
  @Transactional()
  async leave(user: UserAccount, organizationId: string): Promise<void> {
    const membership = await this.lockedMembership(user, organizationId);
    await this.keepAnotherOwner(organizationId, membership);
    await this.organizations.removeMember(organizationId, user.id);
    await this.revokeInvitationsSentBy(organizationId, user.id);
  }

  /**
   * What deleting the account of `user` would do to their organizations. A
   * read, with no lock: the deletion checks again.
   */
  async deletionPreview(user: UserAccount): Promise<AccountDeletionPreview> {
    const all = await this.organizations.findAllForMember(user.id);
    return {
      blocking: all.filter(blocksDeletion).map(named),
      toDelete: all.filter(goesWithDeletion).map(named),
    };
  }

  /**
   * Takes `user` out of every organization, for the deletion of their
   * account: the ones they are the only member of are deleted, with their
   * tasks and invitations; they leave the others, and the invitations they
   * sent stay. Rejects with `SoleOwnerError`, and writes nothing, when they
   * are the only owner of one with other members. Resolves the organizations
   * deleted, with the keys of their logos: delete the files with
   * `ImageStorageService.discard` once that is committed. Run it in the
   * transaction that deletes the account, so the locks hold until the
   * account is gone.
   */
  @Transactional()
  async leaveAllForDeletion(user: UserAccount): Promise<DeletedOrganization[]> {
    const deleted: DeletedOrganization[] = [];
    // By id: two deletions at once lock in the same order, and do not
    // deadlock.
    for (const { id } of await this.organizations.findAllForMember(user.id)) {
      if (!(await this.organizations.lock(id, user.id))) continue;
      // Read after the lock: they may have left while it waited.
      let organization = await this.organizations.findForMember(id, user.id);
      if (!organization) continue;
      if (goesWithDeletion(organization)) {
        // The invitations first, as `delete` does: an acceptance holding one
        // finishes before, and the count below sees its member. The lock
        // does not keep members out.
        await this.invitations.deleteAllOf(id);
        // Locked, and still a member: never `undefined`.
        organization = (await this.organizations.findForMember(id, user.id))!;
        if (goesWithDeletion(organization)) {
          const { logoKey } = (await this.organizations.delete(id))!;
          deleted.push({ name: organization.name, logoKey });
          continue;
        }
      }
      if (blocksDeletion(organization)) throw new SoleOwnerError();
      // The invitations they sent stay, unlike when a member leaves: the
      // invitation is the organization's.
      await this.organizations.removeMember(id, user.id);
    }
    return deleted;
  }

  /**
   * Invites `email` with `role`, in place of the pending invitation the
   * organization has for it, and mails the link once that is committed. When
   * the email cannot be sent the invitation is deleted, and the call rejects
   * with `EmailDeliveryFailedError`: the inviter tries again.
   */
  async invite(
    user: UserAccount,
    organizationId: string,
    email: string,
    role: InvitationRole,
  ): Promise<InvitationWithInviter> {
    const token = randomBytes(32).toString('base64url');
    const { invitation, organizationName } = await this.saveInvitation(
      user,
      organizationId,
      normalizeEmail(email),
      role,
      hashToken(token),
    );
    // After the commit: a mail sent from inside the transaction would go out
    // even if it were rolled back.
    try {
      await this.invitationMailer.send({
        to: invitation.email,
        token,
        role,
        organizationName,
        invitedBy: personLabel(user),
      });
    } catch (error) {
      // By id: an invitation that has replaced this one meanwhile stays. If
      // the delete fails too, the answer is still about the email: the row
      // left holds a token no one received, and the cleanup job takes it.
      await this.invitations
        .delete(organizationId, invitation.id)
        .catch((deleteError: unknown) =>
          this.logger.error(
            { err: deleteError, invitationId: invitation.id },
            'Could not delete an invitation whose email failed',
          ),
        );
      throw new EmailDeliveryFailedError(error);
    }
    // Whoever invites is the caller.
    return {
      ...invitation,
      inviter: {
        id: user.id,
        email: user.email,
        name: user.name,
        photoKey: user.photoKey,
      },
    };
  }

  /** The pending invitations that have not expired. */
  async listInvitations(
    user: UserAccount,
    organizationId: string,
    page: PageParams,
  ): Promise<Page<InvitationWithInviter>> {
    const membership = await this.membership(user.id, organizationId);
    await this.authorization.authorize(
      OrganizationsPolicy,
      'manageInvitations',
      user,
      membership,
    );
    return this.invitations.findPendingPage(organizationId, new Date(), page);
  }

  /** Deletes the invitation: its link stops working. */
  @Transactional()
  async cancelInvitation(
    user: UserAccount,
    organizationId: string,
    invitationId: string,
  ): Promise<void> {
    const membership = await this.lockedMembership(user, organizationId);
    await this.authorization.authorize(
      OrganizationsPolicy,
      'manageInvitations',
      user,
      membership,
    );
    if (!(await this.invitations.delete(organizationId, invitationId))) {
      throw new InvitationNotFoundError();
    }
  }

  /**
   * What the invitation of the token is, without spending it: for the page
   * its link opens, before anyone signs in. An unknown, expired or spent
   * token rejects with `InvalidInvitationTokenError`, as the acceptance does.
   */
  async previewInvitation(token: string): Promise<InvitationPreview> {
    const preview = await this.invitations.findPendingPreview(
      hashToken(token),
      new Date(),
    );
    if (!preview) throw new InvalidInvitationTokenError();
    return preview;
  }

  /**
   * Spends the invitation of the token and makes `user` a member with its
   * role; a member already keeps their role. The invitation proves the email,
   * so the account's is marked verified. An invitation for another email
   * rejects with `InvitationEmailMismatchError` and is not spent.
   */
  @Transactional()
  async acceptInvitation(
    user: UserAccount,
    token: string,
  ): Promise<MemberOrganization> {
    const { organizationId, role } = await this.consumeInvitation(
      token,
      user.email,
    );
    await this.organizations.addMemberUnlessMember(
      organizationId,
      user.id,
      role,
    );
    await this.users.markEmailVerified(user.id, user.email);
    // The membership was just written, or was there: never `undefined`.
    return (await this.organizations.findForMember(organizationId, user.id))!;
  }

  /**
   * The sign-up from the link of an invitation: spends it, and creates the
   * account as a member with its role, its email verified, and no
   * organization of its own; all or none. Rejects as the acceptance does,
   * and with `EmailAlreadyRegisteredError` when the email is taken: the
   * invitation is then not spent.
   */
  @Transactional()
  async createFromInvitation(
    member: NewUser,
    token: string,
  ): Promise<UserAccount> {
    // First: of two sign-ups with the token at once, the second waits on the
    // row the first deletes, finds nothing and creates no account.
    const { organizationId, role } = await this.consumeInvitation(
      token,
      normalizeEmail(member.email),
    );
    // The invitation proves the email.
    const user = await this.users.create({ ...member, emailVerified: true });
    await this.organizations.addMember(organizationId, user.id, role);
    return user;
  }

  /** For the cleanup job. */
  deleteExpiredInvitations(now: Date): Promise<void> {
    return this.invitations.deleteExpired(now);
  }

  // The part of `invite` that writes, in a transaction that ends before the
  // email is sent.
  @Transactional()
  private async saveInvitation(
    user: UserAccount,
    organizationId: string,
    email: string,
    role: InvitationRole,
    tokenHash: string,
  ): Promise<{ invitation: Invitation; organizationName: string }> {
    const { membership, organizationName } = await this.lockedOrganization(
      user,
      organizationId,
    );
    await this.authorization.authorize(
      OrganizationsPolicy,
      'invite',
      user,
      membership,
      role,
    );
    if (await this.organizations.hasMemberWithEmail(organizationId, email)) {
      throw new AlreadyMemberError();
    }
    const invitation = await this.invitations.save({
      organizationId,
      email,
      role,
      invitedBy: user.id,
      tokenHash,
      expiresAt: new Date(Date.now() + this.config.invitationTtlDays * DAY_MS),
    });
    return { invitation, organizationName };
  }

  // The part of `removeMember` that writes, in a transaction that ends before
  // the email is sent.
  @Transactional()
  private async writeRemoval(
    user: UserAccount,
    organizationId: string,
    userId: string,
  ): Promise<{ email: string; organizationName: string }> {
    const { membership, organizationName } = await this.lockedOrganization(
      user,
      organizationId,
    );
    // Who may be removed depends on their role: load them before deciding.
    const member = await this.member(organizationId, userId);
    await this.authorization.authorize(
      OrganizationsPolicy,
      'removeMember',
      user,
      membership,
      member,
    );
    await this.keepAnotherOwner(organizationId, member);
    if (!(await this.organizations.removeMember(organizationId, userId))) {
      throw new MemberNotFoundError();
    }
    await this.revokeInvitationsSentBy(organizationId, userId);
    return { email: member.email, organizationName };
  }

  // The part of `transferOwnership` that writes, in a transaction that ends
  // before the email is sent.
  @Transactional()
  private async writeTransfer(
    user: UserAccount,
    organizationId: string,
    userId: string,
  ): Promise<{ organization: MemberOrganization; newOwnerEmail: string }> {
    const { membership } = await this.lockedOrganization(user, organizationId);
    await this.authorization.authorize(
      OrganizationsPolicy,
      'transferOwnership',
      user,
      membership,
    );
    const member = await this.member(organizationId, userId);
    if (member.role === 'owner') throw new AlreadyOwnerError();
    // The new owner first: the organization never has no owner, not even
    // between the two writes.
    if (!(await this.organizations.setRole(organizationId, userId, 'owner'))) {
      throw new MemberNotFoundError();
    }
    await this.organizations.setRole(organizationId, user.id, 'admin');
    await this.revokeInvitationsSentBy(organizationId, user.id, 'admin');
    // The caller is still a member, under the lock: never `undefined`.
    const organization = (await this.organizations.findForMember(
      organizationId,
      user.id,
    ))!;
    return { organization, newOwnerEmail: member.email };
  }

  // Writes the key of the logo, in a transaction of its own, after the image
  // reached the bucket: the role is checked again under the lock, since it
  // may have changed meanwhile. A refusal here deletes the new file.
  @Transactional()
  private async writeLogoKey(
    user: UserAccount,
    organizationId: string,
    key: string | null,
  ): Promise<SavedImageKey<MemberOrganization>> {
    await this.authorizeLogo(user, organizationId, 'locked');
    // Locked: the organization the membership was found in is still there.
    const { previousKey } = (await this.organizations.setLogoKey(
      organizationId,
      key,
    ))!;
    return {
      previousKey,
      saved: (await this.organizations.findForMember(organizationId, user.id))!,
    };
  }

  // The logo is part of how the organization shows, as its name: whoever may
  // rename it may change it. `locked` takes the lock first, inside a
  // transaction.
  private async authorizeLogo(
    user: UserAccount,
    organizationId: string,
    locked?: 'locked',
  ): Promise<void> {
    const membership = locked
      ? await this.lockedMembership(user, organizationId)
      : await this.membership(user.id, organizationId);
    await this.authorization.authorize(
      OrganizationsPolicy,
      'rename',
      user,
      membership,
    );
  }

  // Deletes the pending invitation of the token, when it is for `email`, and
  // gives it back. Otherwise tells why: another email, whose invitation
  // stays, or a token no longer valid.
  private async consumeInvitation(
    token: string,
    email: string,
  ): Promise<Invitation> {
    const now = new Date();
    const tokenHash = hashToken(token);
    const invitation = await this.invitations.consume(tokenHash, email, now);
    if (invitation) return invitation;
    if (await this.invitations.isPending(tokenHash, now)) {
      throw new InvitationEmailMismatchError();
    }
    throw new InvalidInvitationTokenError();
  }

  // The lock comes first, so the memberships read after it are the ones the
  // change is written over: two owners demoting each other at once take turns.
  private async lockedMembership(
    user: UserAccount,
    organizationId: string,
  ): Promise<Member> {
    return (await this.lockedOrganization(user, organizationId)).membership;
  }

  // `lockedMembership`, with the name of the organization for an email.
  private async lockedOrganization(
    user: UserAccount,
    organizationId: string,
  ): Promise<{ membership: Member; organizationName: string }> {
    const organizationName = await this.organizations.lock(
      organizationId,
      user.id,
    );
    const membership = await this.membership(user.id, organizationId);
    // A membership means the organization was found, and locked.
    return { membership, organizationName: organizationName! };
  }

  // Sends a notice of a change already committed. A failure is logged, with
  // the ids and no email, and the change holds: the caller still succeeds.
  private async notify(
    send: () => Promise<void>,
    message: string,
    context: Record<string, string>,
  ): Promise<void> {
    try {
      await send();
    } catch (error) {
      this.logger.error({ err: error, ...context }, message);
    }
  }

  private async member(
    organizationId: string,
    userId: string,
  ): Promise<Member> {
    const member = await this.organizations.findMember(organizationId, userId);
    if (!member) throw new MemberNotFoundError();
    return member;
  }

  // An invitation stands on the role of who sent it: when they leave, or their
  // new `role` no longer invites as it, it goes. Called under the lock, so no
  // invitation of theirs is being written meanwhile.
  private async revokeInvitationsSentBy(
    organizationId: string,
    userId: string,
    role?: OrganizationRole,
  ): Promise<void> {
    const kept = role ? invitationRolesOf(role) : [];
    const revoked = INVITATION_ROLES.filter((r) => !kept.includes(r));
    if (revoked.length === 0) return;
    await this.invitations.deleteSentBy(organizationId, userId, revoked);
  }

  // Called under the lock, before `member` stops being a member or changes
  // role: an owner must leave another owner behind.
  private async keepAnotherOwner(
    organizationId: string,
    member: Member,
  ): Promise<void> {
    if (member.role !== 'owner') return;
    if ((await this.organizations.countOwners(organizationId)) <= 1) {
      throw new LastOwnerError();
    }
  }
}
