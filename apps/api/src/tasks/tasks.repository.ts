import { Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import {
  and,
  asc,
  count,
  desc,
  eq,
  gt,
  ilike,
  isNull,
  lt,
  or,
  type SQL,
  sql,
} from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import type { DatabaseAdapter } from '../database/database.js';
import { isForeignKeyViolation } from '../database/foreign-key-violation.js';
import { containsPattern } from '../database/like.js';
import { type Page, toPage } from '../database/page.js';
import { isUniqueViolation } from '../database/unique-violation.js';
import { OrganizationNotFoundError } from '../organizations/organizations.errors.js';
import { type Person, users } from '../users/users.table.js';

export type { Person };
import {
  encodeTaskCursor,
  type TaskCursor,
  type TaskSort,
} from './tasks.cursor.js';
import { AssigneeNotMemberError, TaskTitleTakenError } from './tasks.errors.js';
import {
  TASKS_ASSIGNEE_MEMBERSHIP_FKEY,
  TASKS_ORGANIZATION_FKEY,
  TASKS_ORGANIZATION_TITLE_UNIQUE,
  tasks,
  type Task,
  type TaskStatus,
} from './tasks.table.js';

export interface NewTask {
  title: string;
  description?: string;
  status?: TaskStatus;
  dueAt?: Date;
  assigneeId?: string;
}

// A field left out, or `undefined`, keeps its value; an `assigneeId` of
// `null` takes the assignee away.
export type TaskChanges = Partial<Omit<NewTask, 'assigneeId'>> & {
  assigneeId?: string | null;
};

/**
 * A task with its author, `null` once their account is deleted, and its
 * assignee, `null` when it has none.
 */
export type TaskWithPeople = Omit<Task, 'createdBy' | 'assigneeId'> & {
  author: Person | null;
  assignee: Person | null;
};

export interface TaskPageParams {
  limit: number;
  status?: TaskStatus;
  /** A part of the title, in any case. */
  q?: string;
  sort: TaskSort;
  /** Where the previous page ended; none reads the first page. */
  after?: TaskCursor;
}

export type TaskCounts = Record<TaskStatus | 'all', number>;

const author = alias(users, 'author');
const assignee = alias(users, 'assignee');

// Every order ends on the id, so no two tasks tie and the cursor knows where
// the page ended. In PostgreSQL, an ascending order puts the `null` due dates
// last.
const ORDER_BY: Record<TaskSort, SQL[]> = {
  newest: [desc(tasks.id)],
  oldest: [asc(tasks.id)],
  due: [asc(tasks.dueAt), asc(tasks.id)],
};

// The tasks that come after the cursor, in its order.
function afterCursor(cursor: TaskCursor): SQL | undefined {
  switch (cursor.sort) {
    case 'newest':
      return lt(tasks.id, cursor.id);
    case 'oldest':
      return gt(tasks.id, cursor.id);
    case 'due':
      // After a task without a due date come only the others without one.
      return cursor.dueAt === null
        ? and(isNull(tasks.dueAt), gt(tasks.id, cursor.id))
        : or(
            gt(tasks.dueAt, cursor.dueAt),
            and(eq(tasks.dueAt, cursor.dueAt), gt(tasks.id, cursor.id)),
            isNull(tasks.dueAt),
          );
  }
}

// The tasks of the organization the search finds: the list and the counts
// agree on it.
const searchedIn = (organizationId: string, q: string | undefined) =>
  and(
    eq(tasks.organizationId, organizationId),
    q ? ilike(tasks.title, containsPattern(q)) : undefined,
  );

const countOf = (status: TaskStatus) =>
  sql<number>`count(*) filter (where ${eq(tasks.status, status)})`.mapWith(
    Number,
  );

// Every method takes the organization and only sees its tasks.
@Injectable()
export class TasksRepository {
  constructor(private readonly txHost: TransactionHost<DatabaseAdapter>) {}

  /** Inserts, then reads the task back: call it inside a transaction. */
  async create(
    organizationId: string,
    createdBy: string,
    task: NewTask,
  ): Promise<TaskWithPeople> {
    const { id } = await this.mappingConstraints(async () => {
      // The named fields only: an `organizationId` from a request body must
      // not reach a column.
      const [created] = await this.txHost.tx
        .insert(tasks)
        .values({
          organizationId,
          createdBy,
          title: task.title,
          description: task.description,
          status: task.status,
          dueAt: task.dueAt,
          assigneeId: task.assigneeId,
        })
        .returning({ id: tasks.id });
      return created;
    });
    return (await this.findById(organizationId, id))!;
  }

  async findById(
    organizationId: string,
    id: string,
  ): Promise<TaskWithPeople | undefined> {
    const [task] = await this.selectWithPeople().where(
      and(eq(tasks.organizationId, organizationId), eq(tasks.id, id)),
    );
    return task;
  }

  async findPage(
    organizationId: string,
    { limit, status, q, sort, after }: TaskPageParams,
  ): Promise<Page<TaskWithPeople>> {
    // Keyset paging: no OFFSET, and one row more than the page to learn
    // whether there is a next one. `and()` skips the `undefined` filters.
    const rows = await this.selectWithPeople()
      .where(
        and(
          searchedIn(organizationId, q),
          status ? eq(tasks.status, status) : undefined,
          after ? afterCursor(after) : undefined,
        ),
      )
      .orderBy(...ORDER_BY[sort])
      .limit(limit + 1);
    return toPage(rows, limit, (row) => encodeTaskCursor(sort, row));
  }

  /** How many tasks the search finds, in all and in each status. */
  async countByStatus(
    organizationId: string,
    { q }: { q?: string },
  ): Promise<TaskCounts> {
    // One statement, so the counts agree with one another.
    const [counts] = await this.txHost.tx
      .select({
        all: count(),
        todo: countOf('todo'),
        doing: countOf('doing'),
        done: countOf('done'),
      })
      .from(tasks)
      .where(searchedIn(organizationId, q));
    return counts;
  }

  /** Updates, then reads the task back: call it inside a transaction. */
  async update(
    organizationId: string,
    id: string,
    changes: TaskChanges,
  ): Promise<TaskWithPeople | undefined> {
    const updated = await this.mappingConstraints(async () => {
      // One conditional write, not a read and then a save: a task deleted in
      // between stays deleted. Drizzle leaves `undefined` fields untouched.
      const [row] = await this.txHost.tx
        .update(tasks)
        .set({
          title: changes.title,
          description: changes.description,
          status: changes.status,
          dueAt: changes.dueAt,
          assigneeId: changes.assigneeId,
        })
        .where(and(eq(tasks.organizationId, organizationId), eq(tasks.id, id)))
        .returning({ id: tasks.id });
      return row;
    });
    return updated && this.findById(organizationId, id);
  }

  async delete(organizationId: string, id: string): Promise<boolean> {
    const deleted = await this.txHost.tx
      .delete(tasks)
      .where(and(eq(tasks.organizationId, organizationId), eq(tasks.id, id)))
      .returning({ id: tasks.id });
    return deleted.length === 1;
  }

  // The task, with the email, the name and the photo of its author and of its
  // assignee.
  // An account that is not there leaves the person `null`: Drizzle empties the
  // object of a left join that found no row.
  private selectWithPeople() {
    return this.txHost.tx
      .select({
        id: tasks.id,
        organizationId: tasks.organizationId,
        title: tasks.title,
        description: tasks.description,
        status: tasks.status,
        dueAt: tasks.dueAt,
        createdAt: tasks.createdAt,
        updatedAt: tasks.updatedAt,
        author: {
          id: author.id,
          email: author.email,
          name: author.name,
          photoKey: author.photoKey,
        },
        assignee: {
          id: assignee.id,
          email: assignee.email,
          name: assignee.name,
          photoKey: assignee.photoKey,
        },
      })
      .from(tasks)
      .leftJoin(author, eq(author.id, tasks.createdBy))
      .leftJoin(assignee, eq(assignee.id, tasks.assigneeId))
      .$dynamic();
  }

  // The constraints decide, not a lookup before the write: two concurrent
  // requests would both pass the lookup, and a membership may go in between.
  private async mappingConstraints<T>(write: () => Promise<T>): Promise<T> {
    try {
      return await write();
    } catch (error) {
      if (isUniqueViolation(error, TASKS_ORGANIZATION_TITLE_UNIQUE)) {
        throw new TaskTitleTakenError(error);
      }
      if (isForeignKeyViolation(error, TASKS_ASSIGNEE_MEMBERSHIP_FKEY)) {
        throw new AssigneeNotMemberError(error);
      }
      // The membership was checked, then the organization was deleted.
      if (isForeignKeyViolation(error, TASKS_ORGANIZATION_FKEY)) {
        throw new OrganizationNotFoundError(error);
      }
      throw error;
    }
  }
}
