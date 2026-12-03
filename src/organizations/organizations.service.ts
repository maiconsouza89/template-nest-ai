import { AuthorizationService } from '@nestjs/authorization';
import { Injectable } from '@nestjs/common';
import { Transactional } from '@nestjs-cls/transactional';
import type { Page, PageParams } from '../database/page.js';
import {
  type NewUser,
  type UserAccount,
  UsersService,
} from '../users/users.service.js';
import {
  LastOwnerError,
  MemberNotFoundError,
  OrganizationNotFoundError,
} from './organizations.errors.js';
import { OrganizationsPolicy } from './organizations.policy.js';
import {
  type Member,
  type MemberOrganization,
  OrganizationsRepository,
} from './organizations.repository.js';
import type { OrganizationRole } from './organizations.table.js';

// Every method takes the caller first, and finds the organization through
// their membership: one they are not a member of is not found (404), before
// any check of their role (403).
@Injectable()
export class OrganizationsService {
  constructor(
    private readonly users: UsersService,
    private readonly organizations: OrganizationsRepository,
    private readonly authorization: AuthorizationService,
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
    const organization = await this.organizations.create(name);
    await this.organizations.addMember(organization.id, user.id, 'owner');
    return { owner: user, organization: { ...organization, role: 'owner' } };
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
    // Locked: the organization the membership was found in is still there.
    const renamed = await this.organizations.rename(organizationId, name);
    return { ...renamed, role: membership.role };
  }

  async listMembers(
    user: UserAccount,
    organizationId: string,
    page: PageParams,
  ): Promise<Page<Member>> {
    await this.membership(user, organizationId);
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
    return { ...member, role };
  }

  @Transactional()
  async removeMember(
    user: UserAccount,
    organizationId: string,
    userId: string,
  ): Promise<void> {
    const membership = await this.lockedMembership(user, organizationId);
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
  }

  /** Any member leaves, unless they are its last owner. */
  @Transactional()
  async leave(user: UserAccount, organizationId: string): Promise<void> {
    const membership = await this.lockedMembership(user, organizationId);
    await this.keepAnotherOwner(organizationId, membership);
    await this.organizations.removeMember(organizationId, user.id);
  }

  private async membership(
    user: UserAccount,
    organizationId: string,
  ): Promise<Member> {
    const membership = await this.organizations.findMember(
      organizationId,
      user.id,
    );
    if (!membership) throw new OrganizationNotFoundError();
    return membership;
  }

  // The lock comes first, so the memberships read after it are the ones the
  // change is written over: two owners demoting each other at once take turns.
  private async lockedMembership(
    user: UserAccount,
    organizationId: string,
  ): Promise<Member> {
    await this.organizations.lock(organizationId, user.id);
    return this.membership(user, organizationId);
  }

  private async member(
    organizationId: string,
    userId: string,
  ): Promise<Member> {
    const member = await this.organizations.findMember(organizationId, userId);
    if (!member) throw new MemberNotFoundError();
    return member;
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
