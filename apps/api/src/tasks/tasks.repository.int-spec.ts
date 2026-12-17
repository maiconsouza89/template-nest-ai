import type { TestingModule } from '@nestjs/testing';
import { and, eq, sql } from 'drizzle-orm';
import {
  createTestDatabaseModule,
  testDatabase,
} from '../../test/database/postgres-database.js';
import type { Database } from '../database/database.js';
import {
  organizationMembers,
  organizations,
} from '../organizations/organizations.table.js';
import { OrganizationNotFoundError } from '../organizations/organizations.errors.js';
import { users } from '../users/users.table.js';
import { decodeTaskCursor, type TaskSort } from './tasks.cursor.js';
import { AssigneeNotMemberError, TaskTitleTakenError } from './tasks.errors.js';
import {
  type NewTask,
  type TaskWithPeople,
  TasksRepository,
} from './tasks.repository.js';
import { tasks } from './tasks.table.js';

const NO_SUCH_ID = '0198c0de-0000-7000-8000-000000000000';

describe('TasksRepository', () => {
  let module: TestingModule;
  let db: Database;
  let repository: TasksRepository;
  // Ana and Bia are members of Acme; only Ana is a member of Globex. Eva is
  // a member of none.
  let ana: string;
  let bia: string;
  let eva: string;
  let acme: string;
  let globex: string;
  // Ana has a name, Bia none.
  const ANA = () => ({
    id: ana,
    email: 'ana@example.com',
    name: 'Ana Souza',
    photoKey: null,
  });
  const BIA = () => ({
    id: bia,
    email: 'bia@example.com',
    name: null,
    photoKey: null,
  });

  const removeMember = (organizationId: string, userId: string) =>
    db
      .delete(organizationMembers)
      .where(
        and(
          eq(organizationMembers.organizationId, organizationId),
          eq(organizationMembers.userId, userId),
        ),
      );

  // Every page from the first to the last, in `sort` order.
  const walk = async (sort: TaskSort, limit: number) => {
    const walked: TaskWithPeople[] = [];
    let cursor: string | null = null;
    do {
      const page = await repository.findPage(acme, {
        limit,
        sort,
        after: cursor ? decodeTaskCursor(cursor) : undefined,
      });
      walked.push(...page.items);
      cursor = page.nextCursor;
    } while (cursor);
    return walked.map((task) => task.title);
  };

  beforeAll(async () => {
    module = await createTestDatabaseModule({ providers: [TasksRepository] });
    db = testDatabase(module);
    repository = module.get(TasksRepository);
  });

  afterAll(async () => {
    await module.close();
  });

  beforeEach(async () => {
    // Takes the tasks and the members along: the foreign keys cascade.
    await db.delete(organizations);
    await db.delete(users);
    [{ id: ana }, { id: bia }, { id: eva }] = await db
      .insert(users)
      .values(
        ['ana', 'bia', 'eva'].map((name) => ({
          email: `${name}@example.com`,
          name: name === 'ana' ? 'Ana Souza' : null,
          passwordHash: 'hash',
        })),
      )
      .returning({ id: users.id });
    [{ id: acme }, { id: globex }] = await db
      .insert(organizations)
      .values([{ name: 'Acme' }, { name: 'Globex' }])
      .returning({ id: organizations.id });
    await db.insert(organizationMembers).values([
      { organizationId: acme, userId: ana, role: 'owner' },
      { organizationId: acme, userId: bia, role: 'member' },
      { organizationId: globex, userId: ana, role: 'owner' },
    ]);
  });

  describe('create', () => {
    it('creates the task of the organization, with the defaults of the database and its author', async () => {
      const task = await repository.create(acme, ana, {
        title: 'Write the report',
      });

      expect(task).toEqual({
        id: expect.any(String),
        organizationId: acme,
        author: ANA(),
        assignee: null,
        title: 'Write the report',
        description: null,
        status: 'todo',
        dueAt: null,
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date),
      });
    });

    it('gives the task the assignee, with their email', async () => {
      const task = await repository.create(acme, ana, {
        title: 'Write the report',
        assigneeId: bia,
      });

      expect(task).toMatchObject({ author: ANA(), assignee: BIA() });
    });

    it.each([
      ['an account of no organization', () => eva, () => acme],
      ['a member of another organization', () => bia, () => globex],
      ['an account that does not exist', () => NO_SUCH_ID, () => acme],
    ])(
      'rejects as the assignee %s, and writes nothing',
      async (_case, assigneeId, organization) => {
        await expect(
          repository.create(organization(), ana, {
            title: 'Write the report',
            assigneeId: assigneeId(),
          }),
        ).rejects.toThrow(AssigneeNotMemberError);
        await expect(db.select().from(tasks)).resolves.toEqual([]);
      },
    );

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

    it('rejects with OrganizationNotFoundError for an organization deleted meanwhile', async () => {
      await expect(
        repository.create(NO_SUCH_ID, ana, { title: 'Write the report' }),
      ).rejects.toThrow(OrganizationNotFoundError);
    });

    it('lets other database errors through', async () => {
      await expect(
        repository.create(acme, NO_SUCH_ID, { title: 'Write the report' }),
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
        author: null,
      });
    });

    it('empty the assignee of the tasks of the organization a member leaves, and only there', async () => {
      const left = await repository.create(acme, bia, {
        title: 'Write the report',
        assigneeId: ana,
      });
      const kept = await repository.create(globex, ana, {
        title: 'Write the report',
        assigneeId: ana,
      });

      await removeMember(acme, ana);

      await expect(repository.findById(acme, left.id)).resolves.toEqual({
        ...left,
        assignee: null,
      });
      await expect(repository.findById(globex, kept.id)).resolves.toEqual(kept);
    });

    it('keep the author who leaves the organization', async () => {
      const task = await repository.create(acme, bia, {
        title: 'Write the report',
        assigneeId: bia,
      });

      await removeMember(acme, bia);

      await expect(repository.findById(acme, task.id)).resolves.toEqual({
        ...task,
        author: BIA(),
        assignee: null,
      });
    });

    it('empty the assignee when the account is deleted', async () => {
      const task = await repository.create(acme, ana, {
        title: 'Write the report',
        assigneeId: bia,
      });

      await db.delete(users).where(eq(users.id, bia));

      await expect(repository.findById(acme, task.id)).resolves.toEqual({
        ...task,
        assignee: null,
      });
    });

    it('delete the tasks with their organization, assigned or not', async () => {
      await repository.create(acme, ana, {
        title: 'Write the report',
        assigneeId: bia,
      });
      await repository.create(acme, ana, { title: 'Pay the bills' });
      const [kept] = await db
        .insert(tasks)
        .values({ organizationId: globex, title: 'Write the report' })
        .returning();

      await db.delete(organizations).where(eq(organizations.id, acme));

      await expect(db.select().from(tasks)).resolves.toEqual([kept]);
    });

    it('never leave an assignee who is not a member when the membership goes while the task is assigned', async () => {
      // Several rounds, so the race goes both ways.
      for (let round = 0; round < 10; round++) {
        await db
          .insert(organizationMembers)
          .values({ organizationId: acme, userId: bia, role: 'member' })
          .onConflictDoNothing();
        const task = await repository.create(acme, ana, {
          title: `Write the report ${round}`,
        });

        const [assigned] = await Promise.allSettled([
          repository.update(acme, task.id, { assigneeId: bia }),
          removeMember(acme, bia),
        ]);

        if (assigned.status === 'rejected') {
          expect(assigned.reason).toBeInstanceOf(AssigneeNotMemberError);
        }
        await expect(repository.findById(acme, task.id)).resolves.toMatchObject(
          { assignee: null },
        );
      }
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
    // One at a time, so the ids come out in this order. The due dates tie
    // and are missing: what a cursor of the due date alone would trip on.
    const seed = async () => {
      for (const [title, dueAt] of [
        ['none 1', undefined],
        ['10/01 a', '2027-01-10T02:59:00.000Z'],
        ['05/01', '2027-01-05T02:59:00.000Z'],
        ['none 2', undefined],
        ['10/01 b', '2027-01-10T02:59:00.000Z'],
        ['none 3', undefined],
      ] as const) {
        await repository.create(acme, ana, {
          title,
          dueAt: dueAt && new Date(dueAt),
        });
      }
      await repository.create(globex, ana, { title: 'none 1' });
    };

    it.each([
      ['newest', ['none 3', '10/01 b', 'none 2', '05/01', '10/01 a', 'none 1']],
      ['oldest', ['none 1', '10/01 a', '05/01', 'none 2', '10/01 b', 'none 3']],
      ['due', ['05/01', '10/01 a', '10/01 b', 'none 1', 'none 2', 'none 3']],
    ] as const)(
      'walks the tasks of the organization by %s, with no task twice nor missing, whatever the page size',
      async (sort, expected) => {
        await seed();

        for (const limit of [1, 2, 4, 6]) {
          await expect(walk(sort, limit)).resolves.toEqual(expected);
        }
      },
    );

    it('gives no cursor on the last page', async () => {
      await seed();

      const page = await repository.findPage(acme, { limit: 6, sort: 'due' });

      expect(page.nextCursor).toBeNull();
    });

    it('filters by status', async () => {
      const done = await repository.create(acme, ana, {
        title: 'a',
        status: 'done',
      });
      await repository.create(acme, ana, { title: 'b' });

      await expect(
        repository.findPage(acme, {
          limit: 20,
          sort: 'newest',
          status: 'done',
        }),
      ).resolves.toEqual({ items: [done], nextCursor: null });
    });

    it('finds a part of the title in any case, with % and _ as themselves', async () => {
      for (const title of ['Up 100% now', 'Up 1000 now', 'RELATÓRIO', 'up_a']) {
        await repository.create(acme, ana, { title });
      }
      const titles = async (q: string) =>
        (
          await repository.findPage(acme, { limit: 20, sort: 'oldest', q })
        ).items.map((task) => task.title);

      await expect(titles('100%')).resolves.toEqual(['Up 100% now']);
      await expect(titles('relatório')).resolves.toEqual(['RELATÓRIO']);
      await expect(titles('p_')).resolves.toEqual(['up_a']);
    });
  });

  describe('countByStatus', () => {
    it('counts the tasks of the organization the search finds, in each status', async () => {
      await repository.create(acme, ana, { title: 'Report A' });
      await repository.create(acme, ana, { title: 'Report B', status: 'done' });
      await repository.create(acme, ana, { title: 'Bills' });
      await repository.create(globex, ana, { title: 'Report A' });

      await expect(repository.countByStatus(acme, {})).resolves.toEqual({
        all: 3,
        todo: 2,
        doing: 0,
        done: 1,
      });
      await expect(
        repository.countByStatus(acme, { q: 'REPORT' }),
      ).resolves.toEqual({ all: 2, todo: 1, doing: 0, done: 1 });
    });

    it('counts zero in an organization without tasks', async () => {
      await expect(repository.countByStatus(acme, {})).resolves.toEqual({
        all: 0,
        todo: 0,
        doing: 0,
        done: 0,
      });
    });
  });

  describe('update', () => {
    it('changes the given fields only, and touches updatedAt', async () => {
      const task = await repository.create(acme, ana, {
        title: 'Write the report',
        description: 'With the numbers.',
        assigneeId: bia,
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

    it('changes the assignee, and takes it away with null', async () => {
      const task = await repository.create(acme, ana, {
        title: 'Write the report',
      });

      await expect(
        repository.update(acme, task.id, { assigneeId: bia }),
      ).resolves.toMatchObject({ assignee: BIA() });
      await expect(
        repository.update(acme, task.id, { assigneeId: null }),
      ).resolves.toMatchObject({ assignee: null });
    });

    it('rejects an assignee who is not a member, and changes nothing', async () => {
      const task = await repository.create(acme, ana, {
        title: 'Write the report',
      });

      await expect(
        repository.update(acme, task.id, { assigneeId: eva, status: 'done' }),
      ).rejects.toThrow(AssigneeNotMemberError);
      await expect(repository.findById(acme, task.id)).resolves.toEqual(task);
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
