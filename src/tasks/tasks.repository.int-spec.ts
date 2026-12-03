import type { TestingModule } from '@nestjs/testing';
import { eq, sql } from 'drizzle-orm';
import {
  createTestDatabaseModule,
  testDatabase,
} from '../../test/database/postgres-database.js';
import type { Database } from '../database/database.js';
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
  let bia: string;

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
    await db.delete(users);
    [{ id: ana }, { id: bia }] = await db
      .insert(users)
      .values([
        { email: 'ana@example.com', passwordHash: 'hash' },
        { email: 'bia@example.com', passwordHash: 'hash' },
      ])
      .returning({ id: users.id });
  });

  describe('create', () => {
    it('creates the task of the owner, with the defaults of the database', async () => {
      const task = await repository.create(ana, { title: 'Write the report' });

      expect(task).toEqual({
        id: expect.any(String),
        ownerId: ana,
        title: 'Write the report',
        description: null,
        status: 'todo',
        dueAt: null,
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date),
      });
    });

    it('stores the named fields only, for the owner it is given', async () => {
      const task = await repository.create(ana, {
        title: 'Write the report',
        ownerId: bia,
      } as NewTask);

      expect(task.ownerId).toBe(ana);
    });

    it('creates one task when two requests send the same title at once', async () => {
      const create = () =>
        repository.create(ana, { title: 'Write the report' });

      const results = await Promise.allSettled([create(), create()]);

      const rejected = results.filter((result) => result.status === 'rejected');
      expect(rejected).toHaveLength(1);
      expect(rejected[0].reason).toBeInstanceOf(TaskTitleTakenError);
      await expect(db.select().from(tasks)).resolves.toHaveLength(1);
    });

    it('lets two owners have tasks with the same title', async () => {
      await repository.create(ana, { title: 'Write the report' });

      await expect(
        repository.create(bia, { title: 'Write the report' }),
      ).resolves.toMatchObject({ ownerId: bia });
    });

    it('lets other database errors through', async () => {
      await expect(
        repository.create(NO_SUCH_ID, { title: 'Write the report' }),
      ).rejects.toMatchObject({ cause: { code: '23503' } });
    });
  });

  describe('findById', () => {
    it('finds the task of the owner, and no task of another user', async () => {
      const task = await repository.create(ana, { title: 'Write the report' });

      await expect(repository.findById(ana, task.id)).resolves.toEqual(task);
      await expect(repository.findById(bia, task.id)).resolves.toBeUndefined();
    });
  });

  describe('findPage', () => {
    it('walks the tasks of the owner in creation order, a page at a time', async () => {
      // One at a time: the ids must come out in this order.
      const created: string[] = [];
      for (const title of ['a', 'b', 'c']) {
        created.push((await repository.create(ana, { title })).id);
      }
      await repository.create(bia, { title: 'a' });

      const first = await repository.findPage(ana, { limit: 2 });
      const second = await repository.findPage(ana, {
        limit: 2,
        cursor: first.nextCursor!,
      });

      expect(first.items.map((task) => task.id)).toEqual(created.slice(0, 2));
      expect(first.nextCursor).toBe(created[1]);
      expect(second.items.map((task) => task.id)).toEqual(created.slice(2));
      expect(second.nextCursor).toBeNull();
    });

    it('filters by status', async () => {
      const done = await repository.create(ana, { title: 'a', status: 'done' });
      await repository.create(ana, { title: 'b' });

      await expect(
        repository.findPage(ana, { limit: 20, status: 'done' }),
      ).resolves.toEqual({ items: [done], nextCursor: null });
    });
  });

  describe('update', () => {
    it('changes the given fields only, and touches updatedAt', async () => {
      const task = await repository.create(ana, {
        title: 'Write the report',
        description: 'With the numbers.',
      });
      // As if created earlier: now() does not advance fast enough to compare.
      const anHourAgo = new Date(task.updatedAt.getTime() - 3_600_000);
      await db
        .update(tasks)
        .set({ updatedAt: sql`${anHourAgo.toISOString()}::timestamptz` })
        .where(eq(tasks.id, task.id));

      const updated = await repository.update(ana, task.id, { status: 'done' });

      expect(updated).toEqual({
        ...task,
        status: 'done',
        updatedAt: expect.any(Date),
      });
      expect(updated!.updatedAt.getTime()).toBeGreaterThan(anHourAgo.getTime());
    });

    it('resolves with undefined for a task the owner does not have', async () => {
      const task = await repository.create(ana, { title: 'Write the report' });

      await expect(
        repository.update(bia, task.id, { status: 'done' }),
      ).resolves.toBeUndefined();
      await expect(
        repository.update(ana, NO_SUCH_ID, { status: 'done' }),
      ).resolves.toBeUndefined();
      await expect(repository.findById(ana, task.id)).resolves.toEqual(task);
    });

    it('rejects a title another task of the owner has', async () => {
      await repository.create(ana, { title: 'Write the report' });
      const other = await repository.create(ana, { title: 'Send the report' });

      await expect(
        repository.update(ana, other.id, { title: 'Write the report' }),
      ).rejects.toThrow(TaskTitleTakenError);
    });
  });

  describe('delete', () => {
    it('deletes the task of the owner, and no task of another user', async () => {
      const task = await repository.create(ana, { title: 'Write the report' });

      await expect(repository.delete(bia, task.id)).resolves.toBe(false);
      await expect(repository.delete(ana, task.id)).resolves.toBe(true);
      await expect(repository.findById(ana, task.id)).resolves.toBeUndefined();
    });
  });
});
