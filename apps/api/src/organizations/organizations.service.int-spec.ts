import { join } from 'node:path';
import { AuthorizationError, AuthorizationModule } from '@nestjs/authorization';
import {
  FileTemplateEngine,
  InMemoryMailTransport,
  MailModule,
} from '@nestjs/mail';
import type { TestingModule } from '@nestjs/testing';
import {
  createTestDatabaseModule,
  testDatabase,
} from '../../test/database/postgres-database.js';
import type { Database } from '../database/database.js';
import { ImageStorageService } from '../storage/image-storage.service.js';
import { EmailAlreadyRegisteredError } from '../users/users.errors.js';
import { type UserAccount, UsersService } from '../users/users.service.js';
import { users } from '../users/users.table.js';
import {
  InvalidInvitationTokenError,
  LastOwnerError,
  MemberNotFoundError,
  OrganizationNotFoundError,
  SoleOwnerError,
} from './organizations.errors.js';
import { OrganizationsModule } from './organizations.module.js';
import { OrganizationsRepository } from './organizations.repository.js';
import { OrganizationsService } from './organizations.service.js';
import {
  organizationInvitations,
  organizationMembers,
  organizations,
} from './organizations.table.js';

describe('OrganizationsService', () => {
  let module: TestingModule;
  let db: Database;
  let service: OrganizationsService;
  let repository: OrganizationsRepository;
  const mail = new InMemoryMailTransport();

  const signUp = (email: string, name = 'Acme') =>
    service.createWithOwner({ email, passwordHash: 'hash' }, name);
  // The token of the link of the latest invitation mailed to `email`.
  const invitationToken = (email: string) =>
    mail
      .assertSent({ to: email })
      .link('/accept-invitation')
      .searchParams.get('token')!;

  beforeAll(async () => {
    module = await createTestDatabaseModule({
      imports: [
        OrganizationsModule,
        AuthorizationModule.forRoot(),
        MailModule.forRoot({
          transport: mail,
          from: 'no-reply@example.com',
          templates: new FileTemplateEngine({
            dir: join(import.meta.dirname, '../mail/templates'),
          }),
        }),
      ],
    });
    db = testDatabase(module);
    service = module.get(OrganizationsService);
    repository = module.get(OrganizationsRepository);
  });

  afterAll(async () => {
    await module.close();
  });

  beforeEach(async () => {
    vi.restoreAllMocks();
    // Takes the memberships along: the foreign keys cascade.
    await db.delete(users);
    await db.delete(organizations);
  });

  describe('createWithOwner', () => {
    it('creates the account, the organization and the owner membership', async () => {
      const { owner, organization } = await signUp('ana@example.com');

      expect(organization).toMatchObject({ name: 'Acme', role: 'owner' });
      await expect(db.select().from(organizationMembers)).resolves.toEqual([
        {
          organizationId: organization.id,
          userId: owner.id,
          role: 'owner',
          createdAt: expect.any(Date),
        },
      ]);
    });

    it.each([
      ['the organization', 'create'],
      ['the membership', 'addMember'],
    ] as const)('persists nothing when writing %s fails', async (_, method) => {
      vi.spyOn(repository, method).mockRejectedValue(new Error('boom'));

      await expect(signUp('ana@example.com')).rejects.toThrow('boom');

      await expect(db.select().from(users)).resolves.toEqual([]);
      await expect(db.select().from(organizations)).resolves.toEqual([]);
    });

    it('creates no organization when the email is taken', async () => {
      await signUp('ana@example.com');

      await expect(signUp('ANA@example.com', 'Other')).rejects.toThrow(
        EmailAlreadyRegisteredError,
      );

      await expect(db.select().from(organizations)).resolves.toHaveLength(1);
    });
  });

  describe('create', () => {
    let ana: UserAccount;

    beforeEach(async () => {
      ({ owner: ana } = await signUp('ana@example.com'));
    });

    it('creates the organization with the user as its owner', async () => {
      const organization = await service.create(ana, 'Globex');

      expect(organization).toMatchObject({ name: 'Globex', role: 'owner' });
      await expect(
        repository.findForMember(organization.id, ana.id),
      ).resolves.toMatchObject({ name: 'Globex', role: 'owner' });
    });

    it('persists no organization when writing the membership fails', async () => {
      vi.spyOn(repository, 'addMember').mockRejectedValue(new Error('boom'));

      await expect(service.create(ana, 'Globex')).rejects.toThrow('boom');

      await expect(db.select().from(organizations)).resolves.toEqual([
        expect.objectContaining({ name: 'Acme' }),
      ]);
    });
  });

  describe('the last owner', () => {
    let ana: UserAccount;
    let bia: UserAccount;
    let organizationId: string;

    beforeEach(async () => {
      let organization;
      ({ owner: ana, organization } = await signUp('ana@example.com'));
      ({ owner: bia } = await signUp('bia@example.com', 'Bia'));
      organizationId = organization.id;
      await repository.addMember(organizationId, bia.id, 'owner');
      // Holds each change open after counting the owners, so both would count
      // two before either writes, were the changes not taking turns.
      const countOwners = repository.countOwners.bind(repository);
      vi.spyOn(repository, 'countOwners').mockImplementation(async (id) => {
        const owners = await countOwners(id);
        await new Promise((resolve) => setTimeout(resolve, 50));
        return owners;
      });
    });

    it('stays when two owners demote themselves at once', async () => {
      const results = await Promise.allSettled([
        service.changeMemberRole(ana, organizationId, ana.id, 'member'),
        service.changeMemberRole(bia, organizationId, bia.id, 'member'),
      ]);

      const rejected = results.filter((result) => result.status === 'rejected');
      expect(rejected).toHaveLength(1);
      expect(rejected[0].reason).toBeInstanceOf(LastOwnerError);
      await expect(repository.countOwners(organizationId)).resolves.toBe(1);
    });

    it('stays when two owners remove each other at once', async () => {
      const results = await Promise.allSettled([
        service.removeMember(ana, organizationId, bia.id),
        service.removeMember(bia, organizationId, ana.id),
      ]);

      // The second, once it has the lock, is no longer a member.
      const rejected = results.filter((result) => result.status === 'rejected');
      expect(rejected).toHaveLength(1);
      expect(rejected[0].reason).toBeInstanceOf(OrganizationNotFoundError);
      await expect(repository.countOwners(organizationId)).resolves.toBe(1);
    });

    it('stays when two owners leave at once', async () => {
      const results = await Promise.allSettled([
        service.leave(ana, organizationId),
        service.leave(bia, organizationId),
      ]);

      const rejected = results.filter((result) => result.status === 'rejected');
      expect(rejected).toHaveLength(1);
      expect(rejected[0].reason).toBeInstanceOf(LastOwnerError);
      await expect(repository.countOwners(organizationId)).resolves.toBe(1);
    });
  });

  describe('transfer and delete, under the lock', () => {
    let ana: UserAccount;
    let bia: UserAccount;
    let caio: UserAccount;
    let organizationId: string;

    beforeEach(async () => {
      let organization;
      ({ owner: ana, organization } = await signUp('ana@example.com'));
      ({ owner: bia } = await signUp('bia@example.com', 'Bia'));
      ({ owner: caio } = await signUp('caio@example.com', 'Caio'));
      organizationId = organization.id;
      await repository.addMember(organizationId, bia.id, 'owner');
      await repository.addMember(organizationId, caio.id, 'member');
      // Holds each change open after reading the member it acts on, so the
      // other would read the same roles, were the changes not taking turns.
      const findMember = repository.findMember.bind(repository);
      vi.spyOn(repository, 'findMember').mockImplementation(async (...args) => {
        const member = await findMember(...args);
        await new Promise((resolve) => setTimeout(resolve, 50));
        return member;
      });
    });

    const roles = async () =>
      Object.fromEntries(
        (await db.select().from(organizationMembers))
          .filter((row) => row.organizationId === organizationId)
          .map((row) => [row.userId, row.role]),
      );

    it('keeps an owner when two owners transfer to each other at once', async () => {
      await repository.setRole(organizationId, caio.id, 'admin');

      const results = await Promise.allSettled([
        service.transferOwnership(ana, organizationId, caio.id),
        service.transferOwnership(bia, organizationId, caio.id),
      ]);

      // The second finds Caio an owner already.
      expect(results.map((result) => result.status).sort()).toEqual([
        'fulfilled',
        'rejected',
      ]);
      const after = await roles();
      expect(Object.values(after).filter((r) => r === 'owner')).toHaveLength(2);
      expect(after[caio.id]).toBe('owner');
    });

    it('never leaves an owner who is not a member when the target leaves at once', async () => {
      const results = await Promise.allSettled([
        service.transferOwnership(ana, organizationId, caio.id),
        service.leave(caio, organizationId),
      ]);

      const after = await roles();
      if (results[0].status === 'fulfilled') {
        // Caio became an owner, then left, leaving Bia: or the other way.
        expect(after[ana.id]).toBe('admin');
      } else {
        expect(results[0].reason).toBeInstanceOf(MemberNotFoundError);
        expect(after[ana.id]).toBe('owner');
      }
      expect(after[caio.id]).toBeUndefined();
      expect(Object.values(after)).toContain('owner');
    });

    it('deletes the organization while an invitation to it is being accepted, without a deadlock', async () => {
      await service.invite(ana, organizationId, 'duda@example.com', 'member');
      const token = invitationToken('duda@example.com');
      const { owner: duda } = await signUp('duda@example.com', 'Duda');
      // Holds the acceptance between spending the invitation and adding the
      // member: the deletion starts in between.
      const addMember = repository.addMemberUnlessMember.bind(repository);
      vi.spyOn(repository, 'addMemberUnlessMember').mockImplementation(
        async (...args) => {
          await new Promise((resolve) => setTimeout(resolve, 100));
          return addMember(...args);
        },
      );

      const accepting = service.acceptInvitation(duda, token);
      await new Promise((resolve) => setTimeout(resolve, 30));
      const results = await Promise.allSettled([
        accepting,
        service.delete(ana, organizationId),
      ]);

      expect(results.map((result) => result.status)).toEqual([
        'fulfilled',
        'fulfilled',
      ]);
      await expect(roles()).resolves.toEqual({});
    });

    it('deletes the organization, and a removal at once finds it gone or happens before', async () => {
      const results = await Promise.allSettled([
        service.delete(ana, organizationId),
        service.removeMember(bia, organizationId, caio.id),
      ]);

      expect(results[0].status).toBe('fulfilled');
      if (results[1].status === 'rejected') {
        expect(results[1].reason).toBeInstanceOf(OrganizationNotFoundError);
      }
      await expect(service.findOne(bia, organizationId)).rejects.toThrow(
        OrganizationNotFoundError,
      );
      await expect(db.select().from(organizations)).resolves.not.toContainEqual(
        expect.objectContaining({ id: organizationId }),
      );
      await expect(roles()).resolves.toEqual({});
    });
  });

  describe('the logo', () => {
    it('checks the role again when it writes the key: an admin made a member while the image was sent writes nothing', async () => {
      const { owner: ana, organization } = await signUp('ana@example.com');
      const { owner: caio } = await signUp('caio@example.com', 'Caio');
      await repository.addMember(organization.id, caio.id, 'admin');
      await repository.setLogoKey(organization.id, 'logos/old.webp');
      // In place of the bucket: the role changes between the upload and the
      // write of the key, which the service passes.
      vi.spyOn(module.get(ImageStorageService), 'replace').mockImplementation(
        async (_kind, _image, saveKey) => {
          await repository.setRole(organization.id, caio.id, 'member');
          return (await saveKey('logos/new.webp')).saved;
        },
      );

      await expect(
        service.setLogo(caio, organization.id, Buffer.from('image')),
      ).rejects.toThrow(AuthorizationError);

      await expect(
        repository.findForMember(organization.id, ana.id),
      ).resolves.toMatchObject({ logoKey: 'logos/old.webp' });
    });
  });

  describe('leaveAllForDeletion', () => {
    // Every organization with members has an owner.
    const everyOrganizationHasAnOwner = async () => {
      const members = await db.select().from(organizationMembers);
      const ids = new Set(members.map((row) => row.organizationId));
      for (const id of ids) {
        expect(
          members.some(
            (row) => row.organizationId === id && row.role === 'owner',
          ),
        ).toBe(true);
      }
    };
    const organizationNames = async () =>
      (await db.select().from(organizations)).map((row) => row.name).sort();

    it('deletes the organizations of one member, leaves the others and keeps the invitations sent, resolving the names and logos deleted', async () => {
      const { owner: ana, organization: solo } = await signUp(
        'ana@example.com',
        'Solo',
      );
      await repository.setLogoKey(solo.id, 'logos/solo.webp');
      const { owner: caio, organization: beta } = await signUp(
        'caio@example.com',
        'Beta',
      );
      await repository.addMember(beta.id, ana.id, 'admin');
      await service.invite(ana, beta.id, 'eva@example.com', 'member');

      await expect(service.leaveAllForDeletion(ana)).resolves.toEqual([
        { name: 'Solo', logoKey: 'logos/solo.webp' },
      ]);

      await expect(organizationNames()).resolves.toEqual(['Beta']);
      await expect(repository.findMember(beta.id, ana.id)).resolves.toBe(
        undefined,
      );
      await expect(repository.findMember(beta.id, caio.id)).resolves.toEqual(
        expect.objectContaining({ role: 'owner' }),
      );
      await expect(db.select().from(organizationInvitations)).resolves.toEqual([
        expect.objectContaining({
          email: 'eva@example.com',
          invitedBy: ana.id,
        }),
      ]);
    });

    it('CA-16 (005-conta-redesign): writes nothing when one organization blocks, even after the others were handled', async () => {
      // Created first: smaller ids, handled before the one that blocks.
      const { owner: ana, organization: solo } = await signUp(
        'ana@example.com',
        'Solo',
      );
      const { organization: beta } = await signUp('caio@example.com', 'Beta');
      await repository.addMember(beta.id, ana.id, 'owner');
      const { owner: bia } = await signUp('bia@example.com', 'Bia');
      const acme = await service.create(ana, 'Acme');
      await repository.addMember(acme.id, bia.id, 'member');

      await expect(service.deletionPreview(ana)).resolves.toEqual({
        blocking: [{ id: acme.id, name: 'Acme' }],
        toDelete: [{ id: solo.id, name: 'Solo' }],
      });
      await expect(service.leaveAllForDeletion(ana)).rejects.toThrow(
        SoleOwnerError,
      );

      await expect(organizationNames()).resolves.toEqual([
        'Acme',
        'Beta',
        'Bia',
        'Solo',
      ]);
      for (const organizationId of [solo.id, beta.id, acme.id]) {
        await expect(
          repository.findMember(organizationId, ana.id),
        ).resolves.toEqual(expect.objectContaining({ role: 'owner' }));
      }
      await expect(repository.countOwners(beta.id)).resolves.toBe(2);
    });

    it('CA-18 (005-conta-redesign): counts again the members an acceptance under way added, and rejects instead of deleting', async () => {
      const { owner: ana, organization: solo } = await signUp(
        'ana@example.com',
        'Solo',
      );
      await service.invite(ana, solo.id, 'bia@example.com', 'member');
      const token = invitationToken('bia@example.com');
      const { owner: bia } = await signUp('bia@example.com', 'Bia');
      // Holds the acceptance between spending the invitation and adding the
      // member: the deletion starts in between, and waits on the invitation.
      const addMember = repository.addMemberUnlessMember.bind(repository);
      vi.spyOn(repository, 'addMemberUnlessMember').mockImplementation(
        async (...args) => {
          await new Promise((resolve) => setTimeout(resolve, 100));
          return addMember(...args);
        },
      );

      const accepting = service.acceptInvitation(bia, token);
      await new Promise((resolve) => setTimeout(resolve, 30));
      const results = await Promise.allSettled([
        accepting,
        service.leaveAllForDeletion(ana),
      ]);

      expect(results[0].status).toBe('fulfilled');
      expect(results[1]).toMatchObject({
        status: 'rejected',
        reason: expect.any(SoleOwnerError),
      });
      await expect(repository.findMember(solo.id, bia.id)).resolves.toEqual(
        expect.objectContaining({ role: 'member' }),
      );
      await expect(repository.findMember(solo.id, ana.id)).resolves.toEqual(
        expect.objectContaining({ role: 'owner' }),
      );
    });

    it('CA-18 (005-conta-redesign): with an acceptance at once, either rejects with both members in, or deletes and the acceptance finds no invitation', async () => {
      for (let round = 0; round < 5; round++) {
        await db.delete(users);
        await db.delete(organizations);
        mail.clear();
        const { owner: ana, organization: solo } = await signUp(
          'ana@example.com',
          'Solo',
        );
        await service.invite(ana, solo.id, 'bia@example.com', 'member');
        const token = invitationToken('bia@example.com');
        const { owner: bia } = await signUp('bia@example.com', 'Bia');

        const [accepted, left] = await Promise.allSettled([
          service.acceptInvitation(bia, token),
          service.leaveAllForDeletion(ana),
        ]);

        if (accepted.status === 'fulfilled') {
          expect(left).toMatchObject({
            status: 'rejected',
            reason: expect.any(SoleOwnerError),
          });
          await expect(
            repository.findForMember(solo.id, bia.id),
          ).resolves.toMatchObject({ name: 'Solo', memberCount: 2 });
        } else {
          expect(accepted.reason).toBeInstanceOf(InvalidInvitationTokenError);
          expect(left).toEqual({ status: 'fulfilled', value: ['Solo'] });
          await expect(
            repository.findForMember(solo.id, bia.id),
          ).resolves.toBeUndefined();
        }
        await everyOrganizationHasAnOwner();
      }
    });

    it('never leaves an organization without an owner when its two owners delete their accounts at once', async () => {
      const { owner: ana, organization } = await signUp('ana@example.com');
      const { owner: bia } = await signUp('bia@example.com', 'Bia');
      const { owner: caio } = await signUp('caio@example.com', 'Caio');
      await repository.addMember(organization.id, bia.id, 'owner');
      await repository.addMember(organization.id, caio.id, 'member');
      // Holds each deletion open after reading the organization, so the
      // other would read two owners too, were they not taking turns.
      const findForMember = repository.findForMember.bind(repository);
      vi.spyOn(repository, 'findForMember').mockImplementation(
        async (...args) => {
          const found = await findForMember(...args);
          await new Promise((resolve) => setTimeout(resolve, 50));
          return found;
        },
      );

      const results = await Promise.allSettled([
        service.leaveAllForDeletion(ana),
        service.leaveAllForDeletion(bia),
      ]);

      const rejected = results.filter((result) => result.status === 'rejected');
      expect(rejected).toHaveLength(1);
      expect(rejected[0].reason).toBeInstanceOf(SoleOwnerError);
      await expect(repository.countOwners(organization.id)).resolves.toBe(1);
      await everyOrganizationHasAnOwner();
    });
  });

  describe('invitations', () => {
    let ana: UserAccount;
    let bia: UserAccount;
    let organizationId: string;

    beforeEach(async () => {
      let organization;
      ({ owner: ana, organization } = await signUp('ana@example.com'));
      ({ owner: bia } = await signUp('bia@example.com', 'Bia'));
      organizationId = organization.id;
    });

    it('keeps one invitation when the same email is invited twice at once', async () => {
      await Promise.all([
        service.invite(ana, organizationId, 'bia@example.com', 'member'),
        service.invite(ana, organizationId, 'Bia@example.com', 'admin'),
      ]);

      await expect(
        db.select().from(organizationInvitations),
      ).resolves.toHaveLength(1);
    });

    it('makes one membership when the same token is accepted twice at once', async () => {
      await service.invite(ana, organizationId, 'bia@example.com', 'admin');
      const token = invitationToken('bia@example.com');

      const results = await Promise.allSettled([
        service.acceptInvitation(bia, token),
        service.acceptInvitation(bia, token),
      ]);

      const rejected = results.filter((result) => result.status === 'rejected');
      expect(rejected).toHaveLength(1);
      expect(rejected[0].reason).toBeInstanceOf(InvalidInvitationTokenError);
      await expect(
        repository.findMember(organizationId, bia.id),
      ).resolves.toMatchObject({ role: 'admin' });
      await expect(db.select().from(organizationInvitations)).resolves.toEqual(
        [],
      );
    });
  });

  describe('createFromInvitation', () => {
    const EDU = 'edu@example.com';
    let organizationId: string;
    let token: string;

    const accountOf = (email: string) =>
      module.get(UsersService).findCredentialsByEmail(email);
    const signUpFromInvitation = (email = EDU) =>
      service.createFromInvitation({ email, passwordHash: 'hash' }, token);

    beforeEach(async () => {
      const { owner: ana, organization } = await signUp('ana@example.com');
      organizationId = organization.id;
      await service.invite(ana, organizationId, EDU, 'admin');
      token = invitationToken(EDU);
    });

    it('creates the account as a member with the role of the invitation, verified, and spends it', async () => {
      const edu = await signUpFromInvitation('Edu@Example.com');

      expect(edu).toMatchObject({ email: EDU, emailVerified: true });
      await expect(
        repository.findMember(organizationId, edu.id),
      ).resolves.toMatchObject({ role: 'admin' });
      await expect(db.select().from(organizations)).resolves.toHaveLength(1);
      await expect(db.select().from(organizationInvitations)).resolves.toEqual(
        [],
      );
    });

    it.each([
      ['the account', () => vi.spyOn(module.get(UsersService), 'create')],
      ['the membership', () => vi.spyOn(repository, 'addMember')],
    ])(
      'creates no account and keeps the invitation when writing %s fails',
      async (_, spy) => {
        spy().mockRejectedValue(new Error('boom'));

        await expect(signUpFromInvitation()).rejects.toThrow('boom');

        await expect(accountOf(EDU)).resolves.toBeUndefined();
        await expect(
          db.select().from(organizationInvitations),
        ).resolves.toHaveLength(1);
      },
    );

    it('keeps the invitation when the email is taken', async () => {
      await signUp(EDU, 'Edu');

      await expect(signUpFromInvitation()).rejects.toThrow(
        EmailAlreadyRegisteredError,
      );

      await expect(
        db.select().from(organizationInvitations),
      ).resolves.toHaveLength(1);
    });

    it('creates one account when the same token signs up twice at once', async () => {
      const results = await Promise.allSettled([
        signUpFromInvitation(),
        signUpFromInvitation(),
      ]);

      const rejected = results.filter((result) => result.status === 'rejected');
      expect(rejected).toHaveLength(1);
      expect(rejected[0].reason).toBeInstanceOf(InvalidInvitationTokenError);
      await expect(accountOf(EDU)).resolves.toBeDefined();
    });
  });
});
