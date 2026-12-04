import { Injectable } from '@nestjs/common';
import type { Page } from '../database/page.js';
import { OrganizationsService } from '../organizations/organizations.service.js';
import { TaskNotFoundError } from './tasks.errors.js';
import {
  type NewTask,
  type TaskChanges,
  type TaskPageParams,
  TasksRepository,
} from './tasks.repository.js';
import type { Task } from './tasks.table.js';

// Every method takes the caller and the organization first. Any member reaches
// every task of the organization, whatever their role; for anyone else the
// organization is not found (404 `organization_not_found`), and a task of
// another organization is not found either.
//
// The membership is read before the write, without a lock: a member removed
// in the same instant may still write once, as a request that started just
// before the removal would.
@Injectable()
export class TasksService {
  constructor(
    private readonly organizations: OrganizationsService,
    private readonly tasks: TasksRepository,
  ) {}

  async create(
    userId: string,
    organizationId: string,
    task: NewTask,
  ): Promise<Task> {
    await this.organizations.membership(userId, organizationId);
    return this.tasks.create(organizationId, userId, task);
  }

  async list(
    userId: string,
    organizationId: string,
    page: TaskPageParams,
  ): Promise<Page<Task>> {
    await this.organizations.membership(userId, organizationId);
    return this.tasks.findPage(organizationId, page);
  }

  async findOne(
    userId: string,
    organizationId: string,
    id: string,
  ): Promise<Task> {
    await this.organizations.membership(userId, organizationId);
    const task = await this.tasks.findById(organizationId, id);
    if (!task) throw new TaskNotFoundError();
    return task;
  }

  async update(
    userId: string,
    organizationId: string,
    id: string,
    changes: TaskChanges,
  ): Promise<Task> {
    await this.organizations.membership(userId, organizationId);
    const task = await this.tasks.update(organizationId, id, changes);
    if (!task) throw new TaskNotFoundError();
    return task;
  }

  async delete(
    userId: string,
    organizationId: string,
    id: string,
  ): Promise<void> {
    await this.organizations.membership(userId, organizationId);
    if (!(await this.tasks.delete(organizationId, id))) {
      throw new TaskNotFoundError();
    }
  }
}
