import { Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import { and, asc, eq, gt } from 'drizzle-orm';
import type { DatabaseAdapter } from '../database/database.js';
import { type Page, type PageParams, toPage } from '../database/page.js';
import { isUniqueViolation } from '../database/unique-violation.js';
import { TaskTitleTakenError } from './tasks.errors.js';
import {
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
}

// A field left out, or `undefined`, keeps its value.
export type TaskChanges = Partial<NewTask>;

export interface TaskPageParams extends PageParams {
  status?: TaskStatus;
}

// Every method takes the organization and only sees its tasks.
@Injectable()
export class TasksRepository {
  constructor(private readonly txHost: TransactionHost<DatabaseAdapter>) {}

  async create(
    organizationId: string,
    createdBy: string,
    task: NewTask,
  ): Promise<Task> {
    return this.mappingTitleTaken(async () => {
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
        })
        .returning();
      return created;
    });
  }

  async findById(
    organizationId: string,
    id: string,
  ): Promise<Task | undefined> {
    const [task] = await this.txHost.tx
      .select()
      .from(tasks)
      .where(and(eq(tasks.organizationId, organizationId), eq(tasks.id, id)));
    return task;
  }

  async findPage(
    organizationId: string,
    { limit, cursor, status }: TaskPageParams,
  ): Promise<Page<Task>> {
    // Keyset paging: no OFFSET, and one row more than the page to learn
    // whether there is a next one. `and()` skips the `undefined` filters.
    const rows = await this.txHost.tx
      .select()
      .from(tasks)
      .where(
        and(
          eq(tasks.organizationId, organizationId),
          status ? eq(tasks.status, status) : undefined,
          cursor ? gt(tasks.id, cursor) : undefined,
        ),
      )
      .orderBy(asc(tasks.id))
      .limit(limit + 1);
    return toPage(rows, limit);
  }

  async update(
    organizationId: string,
    id: string,
    changes: TaskChanges,
  ): Promise<Task | undefined> {
    return this.mappingTitleTaken(async () => {
      // One conditional write, not a read and then a save: a task deleted in
      // between stays deleted. Drizzle leaves `undefined` fields untouched.
      const [updated] = await this.txHost.tx
        .update(tasks)
        .set({
          title: changes.title,
          description: changes.description,
          status: changes.status,
          dueAt: changes.dueAt,
        })
        .where(and(eq(tasks.organizationId, organizationId), eq(tasks.id, id)))
        .returning();
      return updated;
    });
  }

  async delete(organizationId: string, id: string): Promise<boolean> {
    const deleted = await this.txHost.tx
      .delete(tasks)
      .where(and(eq(tasks.organizationId, organizationId), eq(tasks.id, id)))
      .returning({ id: tasks.id });
    return deleted.length === 1;
  }

  // The constraint decides, not a lookup before the write: two concurrent
  // requests would both pass the lookup.
  private async mappingTitleTaken<T>(write: () => Promise<T>): Promise<T> {
    try {
      return await write();
    } catch (error) {
      if (isUniqueViolation(error, TASKS_ORGANIZATION_TITLE_UNIQUE)) {
        throw new TaskTitleTakenError(error);
      }
      throw error;
    }
  }
}
