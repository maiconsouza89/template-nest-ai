import type { TestingModule } from '@nestjs/testing';
import { TransactionHost } from '@nestjs-cls/transactional';
import { eq } from 'drizzle-orm';
import {
  createTestDatabaseModule,
  testDatabase,
} from '../../test/database/postgres-database.js';
import type { Database, DatabaseAdapter } from '../database/database.js';
import { users } from '../users/users.table.js';
import { decodeMemberCursor } from './member-cursor.js';
import { OrganizationsRepository } from './organizations.repository.js';
import { organizationMembers, organizations } from './organizations.table.js';

describe('OrganizationsRepository', () => {
  let module: TestingModule;
  let db: Database;
  let repository: OrganizationsRepository;
  let ana: string;
  let bia: string;

  beforeAll(async () => {
    module = await createTestDatabaseModule({
      providers: [OrganizationsRepository],
    });
    db = testDatabase(module);
    repository = module.get(OrganizationsRepository);
  });

  afterAll(async () => {
    await module.close();
  });

  beforeEach(async () => {
    await db.delete(users);
    await db.delete(organizations);
    // One at a time: the ids must come out in this order.
    [{ id: ana }] = await db
      .insert(users)
      .values({ email: 'ana@example.com', passwordHash: 'hash' })
      .returning({ id: users.id });
    [{ id: bia }] = await db
      .insert(users)
      .values({ email: 'bia@example.com', passwordHash: 'hash' })
      .returning({ id: users.id });
  });

  describe('findPageForMember', () => {
    it('walks the organizations of the member, with their role, a page at a time', async () => {
      const created: string[] = [];
      for (const name of ['a', 'b', 'c']) {
        const { id } = await repository.create(name);
        await repository.addMember(id, ana, name === 'a' ? 'owner' : 'member');
        created.push(id);
      }
      const other = await repository.create('other');
      await repository.addMember(other.id, bia, 'owner');

      const first = await repository.findPageForMember(ana, { limit: 2 });
      const second = await repository.findPageForMember(ana, {
        limit: 2,
        cursor: first.nextCursor!,
      });

      expect(first.items).toEqual([
        {
          id: created[0],
          name: 'a',
          logoKey: null,
          role: 'owner',
          memberCount: 1,
          ownerCount: 1,
          createdAt: expect.any(Date),
          updatedAt: expect.any(Date),
        },
        expect.objectContaining({ id: created[1], role: 'member' }),
      ]);
      expect(first.nextCursor).toBe(created[1]);
      expect(second.items.map((item) => item.id)).toEqual(created.slice(2));
      expect(second.nextCursor).toBeNull();
    });
  });

  describe('setLogoKey', () => {
    it('writes the key of that organization only, and resolves with the previous one', async () => {
      const acme = await repository.create('Acme');
      const other = await repository.create('Other');

      const first = await repository.setLogoKey(acme.id, 'logos/a.webp');
      const second = await repository.setLogoKey(acme.id, 'logos/b.webp');
      const removed = await repository.setLogoKey(acme.id, null);

      expect(first).toEqual({
        previousKey: null,
        organization: {
          ...acme,
          logoKey: 'logos/a.webp',
          updatedAt: expect.any(Date),
        },
      });
      expect(second?.previousKey).toBe('logos/a.webp');
      expect(removed).toMatchObject({
        previousKey: 'logos/b.webp',
        organization: { logoKey: null },
      });
      const [untouched] = await db
        .select()
        .from(organizations)
        .where(eq(organizations.id, other.id));
      expect(untouched).toEqual(other);
    });

    it('resolves with undefined when there is no such organization', async () => {
      await expect(
        repository.setLogoKey(
          '0198c0de-0000-7000-8000-00000000dead',
          'logos/a.webp',
        ),
      ).resolves.toBeUndefined();
    });

    it('makes two writes in transactions at once read the key one after the other', async () => {
      const { id } = await repository.create('Acme');
      const txHost =
        module.get<TransactionHost<DatabaseAdapter>>(TransactionHost);
      let commitFirst!: () => void;
      const firstHeld = new Promise<void>((resolve) => (commitFirst = resolve));
      let firstWritten!: () => void;
      const written = new Promise<void>((resolve) => (firstWritten = resolve));

      const first = txHost.withTransaction(async () => {
        const result = await repository.setLogoKey(id, 'logos/a.webp');
        firstWritten();
        await firstHeld;
        return result;
      });
      await written;
      let secondDone = false;
      const second = txHost
        .withTransaction(() => repository.setLogoKey(id, 'logos/b.webp'))
        .finally(() => (secondDone = true));
      // The second waits on the row the first holds.
      await new Promise((resolve) => setTimeout(resolve, 100));
      expect(secondDone).toBe(false);
      commitFirst();

      await expect(first).resolves.toMatchObject({ previousKey: null });
      await expect(second).resolves.toMatchObject({
        previousKey: 'logos/a.webp',
        organization: { logoKey: 'logos/b.webp' },
      });
    });
  });

  describe('findMemberPage', () => {
    it('walks the members of the organization, with their email, a page at a time', async () => {
      const { id } = await repository.create('Acme');
      await repository.addMember(id, ana, 'owner');
      await repository.addMember(id, bia, 'member');
      const other = await repository.create('other');
      await repository.addMember(other.id, ana, 'owner');

      const first = await repository.findMemberPage(id, { limit: 1 });
      const second = await repository.findMemberPage(id, {
        limit: 1,
        after: decodeMemberCursor(first.nextCursor!),
      });

      expect(first).toEqual({
        items: [
          {
            userId: ana,
            email: 'ana@example.com',
            name: null,
            photoKey: null,
            role: 'owner',
            joinedAt: expect.any(Date),
          },
        ],
        nextCursor: expect.any(String),
      });
      expect(second).toEqual({
        items: [expect.objectContaining({ userId: bia, role: 'member' })],
        nextCursor: null,
      });
    });
  });
  describe('the counts of an organization', () => {
    it('counts every member and the owners among them', async () => {
      const [{ id: caio }] = await db
        .insert(users)
        .values({ email: 'caio@example.com', passwordHash: 'hash' })
        .returning({ id: users.id });
      const { id } = await repository.create('Acme');
      const counts = async () => {
        const found = await repository.findForMember(id, ana);
        const [listed] = (await repository.findPageForMember(ana, { limit: 1 }))
          .items;
        expect(listed).toEqual(found);
        return { members: found!.memberCount, owners: found!.ownerCount };
      };

      await repository.addMember(id, ana, 'owner');
      await expect(counts()).resolves.toEqual({ members: 1, owners: 1 });
      await repository.addMember(id, bia, 'member');
      await expect(counts()).resolves.toEqual({ members: 2, owners: 1 });
      await repository.setRole(id, bia, 'owner');
      await repository.addMember(id, caio, 'admin');
      await expect(counts()).resolves.toEqual({ members: 3, owners: 2 });
    });

    it('counts only the members of that organization', async () => {
      const { id } = await repository.create('Acme');
      await repository.addMember(id, ana, 'owner');
      const other = await repository.create('other');
      await repository.addMember(other.id, ana, 'owner');
      await repository.addMember(other.id, bia, 'owner');

      await expect(repository.findForMember(id, ana)).resolves.toMatchObject({
        memberCount: 1,
        ownerCount: 1,
      });
    });
  });

  describe('findMemberPage, in the order of joining', () => {
    // Every member of `id`, following the cursor a page of `limit` at a time.
    const walk = async (id: string, limit: number, q?: string) => {
      const userIds: string[] = [];
      let cursor: string | null = null;
      do {
        const page = await repository.findMemberPage(id, {
          limit,
          q,
          after: cursor === null ? undefined : decodeMemberCursor(cursor),
        });
        userIds.push(...page.items.map((member) => member.userId));
        cursor = page.nextCursor;
      } while (cursor !== null);
      return userIds;
    };
    const newUsers = async (...emails: string[]) =>
      (
        await db
          .insert(users)
          .values(emails.map((email) => ({ email, passwordHash: 'hash' })))
          .returning({ id: users.id })
      ).map((user) => user.id);

    it('walks the members by when they joined, not by their account', async () => {
      const { id } = await repository.create('Acme');
      await repository.addMember(id, bia, 'owner');
      await repository.addMember(id, ana, 'member');

      await expect(walk(id, 1)).resolves.toEqual([bia, ana]);
    });

    it('walks the members who joined at the same instant once each, by user id', async () => {
      const others = await newUsers('c@example.com', 'd@example.com');
      const { id } = await repository.create('Acme');
      await repository.addMember(id, bia, 'owner');
      // One statement: one `now()` for every row.
      await db.insert(organizationMembers).values(
        [ana, ...others].map((userId) => ({
          organizationId: id,
          userId,
          role: 'member' as const,
        })),
      );

      await expect(walk(id, 1)).resolves.toEqual([
        bia,
        ...[ana, ...others].sort(),
      ]);
      await expect(walk(id, 2)).resolves.toEqual([
        bia,
        ...[ana, ...others].sort(),
      ]);
    });

    it('finds the members by a part of their email, whatever the case, its wildcards as text', async () => {
      const [percent, plain] = await newUsers(
        '100%sure@example.com',
        '100xsure@example.com',
      );
      const { id } = await repository.create('Acme');
      for (const userId of [ana, bia, percent, plain]) {
        await repository.addMember(id, userId, 'member');
      }

      await expect(walk(id, 10, 'BIA@')).resolves.toEqual([bia]);
      await expect(walk(id, 10, '100%')).resolves.toEqual([percent]);
      await expect(walk(id, 10, 'SURE')).resolves.toEqual([percent, plain]);
      await expect(walk(id, 1, 'sure')).resolves.toEqual([percent, plain]);
    });
  });
});
