import type { TestingModule } from '@nestjs/testing';
import { eq, sql } from 'drizzle-orm';
import {
  createTestDatabaseModule,
  testDatabase,
} from '../../test/database/postgres-database.js';
import type { Database } from '../database/database.js';
import { organizations } from '../organizations/organizations.table.js';
import { users } from '../users/users.table.js';
import { TaskTitleTakenError } from './tasks.errors.js';
import { type NewTask, TasksRepository } from './tasks.repository.js';
import { tasks } from './tasks.table.js';

const NO_SUCH_ID = '0198c0de-0000-7000-8000-000000000000';

describe('TasksRepository', () => {
  let module: TestingModule;
  let db: Database;
  let repository: TasksRepository;
  let ana: string;
  let acme: string;
  let globex: string;

  beforeAll(async () => {
    module = await createTestDatabaseModule({ providers: [TasksRepository] });
    db = testDatabase(module);
    repository = module.get(TasksRepository);
  });

  afterAll(async () => {
    await module.close();
  });

  beforeEach(async () => {
    // Takes the tasks along: the foreign key cascades.
    await db.delete(organizations);
    await db.delete(users);
    [{ id: ana }] = await db
      .insert(users)
      .values({ email: 'ana@example.com', passwordHash: 'hash' })
      .returning({ id: users.id });
    [{ id: acme }, { id: globex }] = await db
      .insert(organizations)
      .values([{ name: 'Acme' }, { name: 'Globex' }])
      .returning({ id: organizations.id });
  });

  describe('create', () => {
    it('creates the task of the organization, with the defaults of the database', async () => {
      const task = await repository.create(acme, ana, {
        title: 'Write the report',
      });

      expect(task).toEqual({
        id: expect.any(String),
        organizationId: acme,
        createdBy: ana,
        title: 'Write the report',
        description: null,
        status: 'todo',
        dueAt: null,
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date),
      });
    });

    it('stores the named fields only, in the organization it is given', async () => {
      const task = await repository.create(acme, ana, {
        title: 'Write the report',
        organizationId: globex,
      } as NewTask);

      expect(task.organizationId).toBe(acme);
    });

    it('creates one task when two requests send the same title at once', async () => {
      const create = () =>
        repository.create(acme, ana, { title: 'Write the report' });

      const results = await Promise.allSettled([create(), create()]);

      const rejected = results.filter((result) => result.status === 'rejected');
      expect(rejected).toHaveLength(1);
      expect(rejected[0].reason).toBeInstanceOf(TaskTitleTakenError);
      await expect(db.select().from(tasks)).resolves.toHaveLength(1);
    });

    it('lets two organizations have tasks with the same title', async () => {
      await repository.create(acme, ana, { title: 'Write the report' });

      await expect(
        repository.create(globex, ana, { title: 'Write the report' }),
      ).resolves.toMatchObject({ organizationId: globex });
    });

    it('lets other database errors through', async () => {
      await expect(
        repository.create(NO_SUCH_ID, ana, { title: 'Write the report' }),
      ).rejects.toMatchObject({ cause: { code: '23503' } });
    });
  });

  describe('the foreign keys', () => {
    it('keep the task, without its author, when the account is deleted', async () => {
      const task = await repository.create(acme, ana, {
        title: 'Write the report',
      });

      await db.delete(users).where(eq(users.id, ana));

      await expect(repository.findById(acme, task.id)).resolves.toEqual({
        ...task,
        createdBy: null,
      });
    });

    it('delete the tasks with their organization', async () => {
      await repository.create(acme, ana, { title: 'Write the report' });
      const kept = await repository.create(globex, ana, {
        title: 'Write the report',
      });

      await db.delete(organizations).where(eq(organizations.id, acme));

      await expect(db.select().from(tasks)).resolves.toEqual([kept]);
    });
  });

  describe('findById', () => {
    it('finds the task of the organization, and no task of another one', async () => {
      const task = await repository.create(acme, ana, {
        title: 'Write the report',
      });

      await expect(repository.findById(acme, task.id)).resolves.toEqual(task);
      await expect(
        repository.findById(globex, task.id),
      ).resolves.toBeUndefined();
    });
  });

  describe('findPage', () => {
    it('walks the tasks of the organization in creation order, a page at a time', async () => {
      // One at a time: the ids must come out in this order.
      const created: string[] = [];
      for (const title of ['a', 'b', 'c']) {
        created.push((await repository.create(acme, ana, { title })).id);
      }
      await repository.create(globex, ana, { title: 'a' });

      const first = await repository.findPage(acme, { limit: 2 });
      const second = await repository.findPage(acme, {
        limit: 2,
        cursor: first.nextCursor!,
      });

      expect(first.items.map((task) => task.id)).toEqual(created.slice(0, 2));
      expect(first.nextCursor).toBe(created[1]);
      expect(second.items.map((task) => task.id)).toEqual(created.slice(2));
      expect(second.nextCursor).toBeNull();
    });

    it('filters by status', async () => {
      const done = await repository.create(acme, ana, {
        title: 'a',
        status: 'done',
      });
      await repository.create(acme, ana, { title: 'b' });

      await expect(
        repository.findPage(acme, { limit: 20, status: 'done' }),
      ).resolves.toEqual({ items: [done], nextCursor: null });
    });
  });

  describe('update', () => {
    it('changes the given fields only, and touches updatedAt', async () => {
      const task = await repository.create(acme, ana, {
        title: 'Write the report',
        description: 'With the numbers.',
      });
      // As if created earlier: now() does not advance fast enough to compare.
      const anHourAgo = new Date(task.updatedAt.getTime() - 3_600_000);
      await db
        .update(tasks)
        .set({ updatedAt: sql`${anHourAgo.toISOString()}::timestamptz` })
        .where(eq(tasks.id, task.id));

      const updated = await repository.update(acme, task.id, {
        status: 'done',
      });

      expect(updated).toEqual({
        ...task,
        status: 'done',
        updatedAt: expect.any(Date),
      });
      expect(updated!.updatedAt.getTime()).toBeGreaterThan(anHourAgo.getTime());
    });

    it('resolves with undefined for a task the organization does not have', async () => {
      const task = await repository.create(acme, ana, {
        title: 'Write the report',
      });

      await expect(
        repository.update(globex, task.id, { status: 'done' }),
      ).resolves.toBeUndefined();
      await expect(
        repository.update(acme, NO_SUCH_ID, { status: 'done' }),
      ).resolves.toBeUndefined();
      await expect(repository.findById(acme, task.id)).resolves.toEqual(task);
    });

    it('rejects a title another task of the organization has', async () => {
      await repository.create(acme, ana, { title: 'Write the report' });
      const other = await repository.create(acme, ana, {
        title: 'Send the report',
      });

      await expect(
        repository.update(acme, other.id, { title: 'Write the report' }),
      ).rejects.toThrow(TaskTitleTakenError);
    });
  });

  describe('delete', () => {
    it('deletes the task of the organization, and no task of another one', async () => {
      const task = await repository.create(acme, ana, {
        title: 'Write the report',
      });

      await expect(repository.delete(globex, task.id)).resolves.toBe(false);
      await expect(repository.delete(acme, task.id)).resolves.toBe(true);
      await expect(repository.findById(acme, task.id)).resolves.toBeUndefined();
    });
  });
});
