import type { TestingModule } from '@nestjs/testing';
import {
  createTestDatabaseModule,
  testDatabase,
} from '../../test/database/postgres-database.js';
import type { Database } from '../database/database.js';
import { users } from '../users/users.table.js';
import { OrganizationsRepository } from './organizations.repository.js';
import { organizations } from './organizations.table.js';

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
          role: 'owner',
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
        cursor: first.nextCursor!,
      });

      expect(first).toEqual({
        items: [
          {
            userId: ana,
            email: 'ana@example.com',
            role: 'owner',
            joinedAt: expect.any(Date),
          },
        ],
        nextCursor: ana,
      });
      expect(second).toEqual({
        items: [expect.objectContaining({ userId: bia, role: 'member' })],
        nextCursor: null,
      });
    });
  });
});
