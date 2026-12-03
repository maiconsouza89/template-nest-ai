import { AuthorizationModule } from '@nestjs/authorization';
import type { TestingModule } from '@nestjs/testing';
import {
  createTestDatabaseModule,
  testDatabase,
} from '../../test/database/postgres-database.js';
import type { Database } from '../database/database.js';
import { EmailAlreadyRegisteredError } from '../users/users.errors.js';
import type { UserAccount } from '../users/users.service.js';
import { users } from '../users/users.table.js';
import {
  LastOwnerError,
  OrganizationNotFoundError,
} from './organizations.errors.js';
import { OrganizationsModule } from './organizations.module.js';
import { OrganizationsRepository } from './organizations.repository.js';
import { OrganizationsService } from './organizations.service.js';
import { organizationMembers, organizations } from './organizations.table.js';

describe('OrganizationsService', () => {
  let module: TestingModule;
  let db: Database;
  let service: OrganizationsService;
  let repository: OrganizationsRepository;

  const signUp = (email: string, name = 'Acme') =>
    service.createWithOwner({ email, passwordHash: 'hash' }, name);

  beforeAll(async () => {
    module = await createTestDatabaseModule({
      imports: [OrganizationsModule, AuthorizationModule.forRoot()],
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
});
