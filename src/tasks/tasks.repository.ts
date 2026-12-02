import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, eq, gt } from 'drizzle-orm';
import type { Database } from '../database/database.js';
import { type Page, type PageParams, toPage } from '../database/page.js';
import { isUniqueViolation } from '../database/unique-violation.js';
import { TaskTitleTakenError } from './tasks.errors.js';
import {
  TASKS_OWNER_TITLE_UNIQUE,
  tasks,
  type Task,
  type TaskStatus,
} from './tasks.table.js';

export interface NewTask {
  title: string;
  description?: string;
  status?: TaskStatus;
  dueAt?: Date;
}

/**
 * The fields to change: at least one. A field left out, or `undefined`, keeps
 * its value.
 */
export type TaskChanges = Partial<NewTask>;

export interface TaskPageParams extends PageParams {
  /** Only the tasks in this status. */
  status?: TaskStatus;
}

/**
 * The queries of the tasks feature. Inject it with `TASKS_REPOSITORY`. Every
 * method takes the owner and only sees their tasks: the task of another user
 * is the same as no task.
 */
export interface TasksRepository {
  /** Rejects with `TaskTitleTakenError` when the owner has a task with the title. */
  create(ownerId: string, task: NewTask): Promise<Task>;
  findById(ownerId: string, id: string): Promise<Task | undefined>;
  /** A page of the owner's tasks in id order, which follows the order they were created in. */
  findPage(ownerId: string, page: TaskPageParams): Promise<Page<Task>>;
  /**
   * Resolves with the updated task, or `undefined` when the owner has no such
   * task. Rejects with `TaskTitleTakenError` when the new title is taken.
   */
  update(
    ownerId: string,
    id: string,
    changes: TaskChanges,
  ): Promise<Task | undefined>;
  /** Resolves `false` when the owner has no such task. */
  delete(ownerId: string, id: string): Promise<boolean>;
}

export const TASKS_REPOSITORY = Symbol('TASKS_REPOSITORY');

@Injectable()
export class DrizzleTasksRepository implements TasksRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async create(ownerId: string, task: NewTask): Promise<Task> {
    return this.mappingTitleTaken(async () => {
      // The named fields only: whatever else the object carries (an `ownerId`
      // from a request body) must not reach a column.
      const [created] = await this.db
        .insert(tasks)
        .values({
          ownerId,
          title: task.title,
          description: task.description,
          status: task.status,
          dueAt: task.dueAt,
        })
        .returning();
      return created;
    });
  }

  async findById(ownerId: string, id: string): Promise<Task | undefined> {
    const [task] = await this.db
      .select()
      .from(tasks)
      .where(and(eq(tasks.ownerId, ownerId), eq(tasks.id, id)));
    return task;
  }

  async findPage(
    ownerId: string,
    { limit, cursor, status }: TaskPageParams,
  ): Promise<Page<Task>> {
    // Keyset paging on the primary key: no OFFSET, and one row more than the
    // page to learn whether there is a next one. `and()` skips the filters
    // that are `undefined`.
    const rows = await this.db
      .select()
      .from(tasks)
      .where(
        and(
          eq(tasks.ownerId, ownerId),
          status ? eq(tasks.status, status) : undefined,
          cursor ? gt(tasks.id, cursor) : undefined,
        ),
      )
      .orderBy(asc(tasks.id))
      .limit(limit + 1);
    return toPage(rows, limit);
  }

  async update(
    ownerId: string,
    id: string,
    changes: TaskChanges,
  ): Promise<Task | undefined> {
    return this.mappingTitleTaken(async () => {
      // One conditional write, not a read and then a save: a task deleted in
      // between stays deleted. Drizzle leaves `undefined` fields untouched.
      const [updated] = await this.db
        .update(tasks)
        .set({
          title: changes.title,
          description: changes.description,
          status: changes.status,
          dueAt: changes.dueAt,
        })
        .where(and(eq(tasks.ownerId, ownerId), eq(tasks.id, id)))
        .returning();
      return updated;
    });
  }

  async delete(ownerId: string, id: string): Promise<boolean> {
    const deleted = await this.db
      .delete(tasks)
      .where(and(eq(tasks.ownerId, ownerId), eq(tasks.id, id)))
      .returning({ id: tasks.id });
    return deleted.length === 1;
  }

  // The constraint decides, not a lookup before the write: two concurrent
  // requests would both pass the lookup.
  private async mappingTitleTaken<T>(write: () => Promise<T>): Promise<T> {
    try {
      return await write();
    } catch (error) {
      if (isUniqueViolation(error, TASKS_OWNER_TITLE_UNIQUE)) {
        throw new TaskTitleTakenError({ cause: error });
      }
      throw error;
    }
  }
}
