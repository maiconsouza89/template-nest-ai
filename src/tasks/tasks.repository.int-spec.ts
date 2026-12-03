import { eq, sql } from 'drizzle-orm';
import { createTestDatabase } from '../../test/database/postgres-database.js';
import type { Database } from '../database/database.js';
import { users } from '../users/users.table.js';
import { TaskTitleTakenError } from './tasks.errors.js';
import { DrizzleTasksRepository, type NewTask } from './tasks.repository.js';
import { tasks } from './tasks.table.js';

const UUID_V7 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const NO_SUCH_ID = '0198c0de-0000-7000-8000-000000000000';

describe('DrizzleTasksRepository', () => {
  let db: Database;
  let repository: DrizzleTasksRepository;
  let ana: string;
  let bia: string;

  beforeAll(async () => {
    db = await createTestDatabase();
    repository = new DrizzleTasksRepository(db);
  });

  afterAll(async () => {
    await db.$client.end();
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
    it('creates a task with the defaults of the database', async () => {
      const task = await repository.create(ana, { title: 'Write the report' });

      expect(task).toEqual({
        id: expect.stringMatching(UUID_V7),
        ownerId: ana,
        title: 'Write the report',
        description: null,
        status: 'todo',
        dueAt: null,
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date),
      });
      await expect(db.select().from(tasks)).resolves.toEqual([task]);
    });

    it('stores every field it is given', async () => {
      const dueAt = new Date('2026-02-01T12:00:00Z');

      await expect(
        repository.create(ana, {
          title: 'Write the report',
          description: 'With the numbers.',
          status: 'doing',
          dueAt,
        }),
      ).resolves.toMatchObject({
        description: 'With the numbers.',
        status: 'doing',
        dueAt,
      });
    });

    it('stores the named fields only, for the owner it is given', async () => {
      const task = await repository.create(ana, {
        title: 'Write the report',
        ownerId: bia,
        id: NO_SUCH_ID,
      } as NewTask);

      expect(task.ownerId).toBe(ana);
      expect(task.id).not.toBe(NO_SUCH_ID);
    });

    it('rejects a title the owner already has with a domain error', async () => {
      await repository.create(ana, { title: 'Write the report' });

      await expect(
        repository.create(ana, { title: 'Write the report' }),
      ).rejects.toThrow(TaskTitleTakenError);
      await expect(db.select().from(tasks)).resolves.toHaveLength(1);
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
      await expect(
        repository.findById(ana, NO_SUCH_ID),
      ).resolves.toBeUndefined();
    });
  });

  describe('findPage', () => {
    // One at a time: the ids must come out in this order.
    const createTasks = async (
      ownerId: string,
      titles: string[],
      task: Partial<NewTask> = {},
    ): Promise<string[]> => {
      const created: string[] = [];
      for (const title of titles) {
        const { id } = await repository.create(ownerId, { ...task, title });
        created.push(id);
      }
      return created;
    };
    const ids = (items: { id: string }[]) => items.map((item) => item.id);

    it('walks the tasks of the owner in creation order, a page at a time', async () => {
      const created = await createTasks(ana, ['a', 'b', 'c', 'd', 'e']);

      const first = await repository.findPage(ana, { limit: 2 });
      const second = await repository.findPage(ana, {
        limit: 2,
        cursor: first.nextCursor!,
      });
      const third = await repository.findPage(ana, {
        limit: 2,
        cursor: second.nextCursor!,
      });

      expect(ids(first.items)).toEqual(created.slice(0, 2));
      expect(first.nextCursor).toBe(created[1]);
      expect(ids(second.items)).toEqual(created.slice(2, 4));
      expect(ids(third.items)).toEqual(created.slice(4));
      expect(third.nextCursor).toBeNull();
    });

    it('leaves out the tasks of other users', async () => {
      const [mine] = await createTasks(ana, ['a']);
      await createTasks(bia, ['a', 'b']);

      const page = await repository.findPage(ana, { limit: 20 });

      expect(ids(page.items)).toEqual([mine]);
    });

    it('filters by status, across pages', async () => {
      const [first] = await createTasks(ana, ['a'], { status: 'done' });
      await createTasks(ana, ['b', 'c']);
      const [last] = await createTasks(ana, ['d'], { status: 'done' });

      const page = await repository.findPage(ana, { limit: 1, status: 'done' });
      const rest = await repository.findPage(ana, {
        limit: 1,
        status: 'done',
        cursor: page.nextCursor!,
      });

      expect(ids(page.items)).toEqual([first]);
      expect(ids(rest.items)).toEqual([last]);
      expect(rest.nextCursor).toBeNull();
    });

    it('resolves with an empty page when the owner has no tasks', async () => {
      await expect(repository.findPage(ana, { limit: 20 })).resolves.toEqual({
        items: [],
        nextCursor: null,
      });
    });
  });

  describe('update', () => {
    it('changes the given fields only and touches updatedAt', async () => {
      const dueAt = new Date('2026-02-01T12:00:00Z');
      const task = await repository.create(ana, {
        title: 'Write the report',
        description: 'With the numbers.',
        dueAt,
      });
      // As if created earlier: now() does not advance fast enough to compare.
      await db
        .update(tasks)
        .set({ updatedAt: sql`now() - interval '1 hour'` })
        .where(eq(tasks.id, task.id));

      const updated = await repository.update(ana, task.id, {
        status: 'done',
        title: undefined,
      });

      expect(updated).toEqual({
        ...task,
        status: 'done',
        updatedAt: expect.any(Date),
      });
      expect(updated!.updatedAt.getTime()).toBeGreaterThanOrEqual(
        task.updatedAt.getTime(),
      );
    });

    it('changes no task of another user', async () => {
      const task = await repository.create(ana, { title: 'Write the report' });

      await expect(
        repository.update(bia, task.id, { status: 'done' }),
      ).resolves.toBeUndefined();
      await expect(repository.findById(ana, task.id)).resolves.toEqual(task);
    });

    it('resolves with undefined when there is no such task', async () => {
      await expect(
        repository.update(ana, NO_SUCH_ID, { status: 'done' }),
      ).resolves.toBeUndefined();
    });

    it('rejects a title another task of the owner has', async () => {
      await repository.create(ana, { title: 'Write the report' });
      const other = await repository.create(ana, { title: 'Send the report' });

      await expect(
        repository.update(ana, other.id, { title: 'Write the report' }),
      ).rejects.toThrow(TaskTitleTakenError);
    });

    it('accepts the title the task already has', async () => {
      const task = await repository.create(ana, { title: 'Write the report' });

      await expect(
        repository.update(ana, task.id, { title: 'Write the report' }),
      ).resolves.toMatchObject({ id: task.id });
    });
  });

  describe('delete', () => {
    it('deletes the task of the owner', async () => {
      const task = await repository.create(ana, { title: 'Write the report' });
      const kept = await repository.create(ana, { title: 'Send the report' });

      await expect(repository.delete(ana, task.id)).resolves.toBe(true);
      await expect(db.select().from(tasks)).resolves.toEqual([kept]);
    });

    it('deletes no task of another user, and resolves false', async () => {
      const task = await repository.create(ana, { title: 'Write the report' });

      await expect(repository.delete(bia, task.id)).resolves.toBe(false);
      await expect(repository.delete(ana, NO_SUCH_ID)).resolves.toBe(false);
      await expect(db.select().from(tasks)).resolves.toEqual([task]);
    });
  });

  it('deletes the tasks of a user with the account', async () => {
    await repository.create(ana, { title: 'Write the report' });
    const kept = await repository.create(bia, { title: 'Write the report' });

    await db.delete(users).where(eq(users.id, ana));

    await expect(db.select().from(tasks)).resolves.toEqual([kept]);
  });

  it('refuses a status the application does not know', async () => {
    await expect(
      db.execute(
        sql`INSERT INTO tasks (owner_id, title, status) VALUES (${ana}, 'x', 'archived')`,
      ),
    ).rejects.toMatchObject({ cause: { code: '23514' } });
  });
});
