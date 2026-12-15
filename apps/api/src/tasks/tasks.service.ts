import { Injectable } from '@nestjs/common';
import { Transactional } from '@nestjs-cls/transactional';
import type { Page } from '../database/page.js';
import { OrganizationsService } from '../organizations/organizations.service.js';
import { TaskNotFoundError } from './tasks.errors.js';
import {
  type NewTask,
  type TaskChanges,
  type TaskCounts,
  type TaskPageParams,
  TasksRepository,
  type TaskWithPeople,
} from './tasks.repository.js';

// Every method takes the caller and the organization first. Any member reaches
// every task of the organization, whatever their role; for anyone else the
// organization is not found (404 `organization_not_found`), and a task of
// another organization is not found either.
//
// The membership is read before the write, without a lock: a member removed
// in the same instant may still write once, as a request that started just
// before the removal would. The assignee, though, is checked by the database:
// a task never points to someone who is not a member.
@Injectable()
export class TasksService {
  constructor(
    private readonly organizations: OrganizationsService,
    private readonly tasks: TasksRepository,
  ) {}

  // A transaction, so the task is read back on the connection that wrote it.
  @Transactional()
  async create(
    userId: string,
    organizationId: string,
    task: NewTask,
  ): Promise<TaskWithPeople> {
    await this.organizations.membership(userId, organizationId);
    return this.tasks.create(organizationId, userId, task);
  }

  async list(
    userId: string,
    organizationId: string,
    page: TaskPageParams,
  ): Promise<Page<TaskWithPeople>> {
    await this.organizations.membership(userId, organizationId);
    return this.tasks.findPage(organizationId, page);
  }

  async counts(
    userId: string,
    organizationId: string,
    search: { q?: string },
  ): Promise<TaskCounts> {
    await this.organizations.membership(userId, organizationId);
    return this.tasks.countByStatus(organizationId, search);
  }

  async findOne(
    userId: string,
    organizationId: string,
    id: string,
  ): Promise<TaskWithPeople> {
    await this.organizations.membership(userId, organizationId);
    const task = await this.tasks.findById(organizationId, id);
    if (!task) throw new TaskNotFoundError();
    return task;
  }

  // A transaction, so the task is read back on the connection that wrote it.
  @Transactional()
  async update(
    userId: string,
    organizationId: string,
    id: string,
    changes: TaskChanges,
  ): Promise<TaskWithPeople> {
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
