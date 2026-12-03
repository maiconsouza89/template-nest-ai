import { Injectable } from '@nestjs/common';
import type { Page } from '../database/page.js';
import { TaskNotFoundError } from './tasks.errors.js';
import {
  type NewTask,
  type TaskChanges,
  type TaskPageParams,
  TasksRepository,
} from './tasks.repository.js';
import type { Task } from './tasks.table.js';

// Every method takes the owner first: the task of another user is not found.
@Injectable()
export class TasksService {
  constructor(private readonly tasks: TasksRepository) {}

  create(ownerId: string, task: NewTask): Promise<Task> {
    return this.tasks.create(ownerId, task);
  }

  list(ownerId: string, page: TaskPageParams): Promise<Page<Task>> {
    return this.tasks.findPage(ownerId, page);
  }

  async findOne(ownerId: string, id: string): Promise<Task> {
    const task = await this.tasks.findById(ownerId, id);
    if (!task) throw new TaskNotFoundError();
    return task;
  }

  async update(
    ownerId: string,
    id: string,
    changes: TaskChanges,
  ): Promise<Task> {
    const task = await this.tasks.update(ownerId, id, changes);
    if (!task) throw new TaskNotFoundError();
    return task;
  }

  async delete(ownerId: string, id: string): Promise<void> {
    if (!(await this.tasks.delete(ownerId, id))) throw new TaskNotFoundError();
  }
}
