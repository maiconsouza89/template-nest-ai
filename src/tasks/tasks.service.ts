import { Inject, Injectable } from '@nestjs/common';
import type { Page } from '../database/page.js';
import { TaskNotFoundError } from './tasks.errors.js';
import {
  TASKS_REPOSITORY,
  type NewTask,
  type TaskChanges,
  type TaskPageParams,
  type TasksRepository,
} from './tasks.repository.js';
import type { Task } from './tasks.table.js';

/**
 * The tasks of one user. Every method takes the owner first and never leaves
 * their tasks: the task of another user is not found, whoever asks.
 */
@Injectable()
export class TasksService {
  constructor(
    @Inject(TASKS_REPOSITORY) private readonly tasks: TasksRepository,
  ) {}

  /** Rejects with `TaskTitleTakenError` when the owner has a task with the title. */
  create(ownerId: string, task: NewTask): Promise<Task> {
    return this.tasks.create(ownerId, task);
  }

  /** A page of the owner's tasks, oldest first. */
  list(ownerId: string, page: TaskPageParams): Promise<Page<Task>> {
    return this.tasks.findPage(ownerId, page);
  }

  /** Rejects with `TaskNotFoundError` when the owner has no such task. */
  async findOne(ownerId: string, id: string): Promise<Task> {
    const task = await this.tasks.findById(ownerId, id);
    if (!task) throw new TaskNotFoundError();
    return task;
  }

  /**
   * Rejects with `TaskNotFoundError` when the owner has no such task, and
   * with `TaskTitleTakenError` when the new title is taken.
   */
  async update(
    ownerId: string,
    id: string,
    changes: TaskChanges,
  ): Promise<Task> {
    const task = await this.tasks.update(ownerId, id, changes);
    if (!task) throw new TaskNotFoundError();
    return task;
  }

  /** Rejects with `TaskNotFoundError` when the owner has no such task. */
  async delete(ownerId: string, id: string): Promise<void> {
    if (!(await this.tasks.delete(ownerId, id))) throw new TaskNotFoundError();
  }
}
