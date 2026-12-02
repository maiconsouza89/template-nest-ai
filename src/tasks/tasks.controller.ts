import { Authenticate, CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import { mapPage, type Page } from '../database/page.js';
import { IdParamPipe } from '../http/id-param.pipe.js';
import { TaskNotFoundError } from './tasks.errors.js';
import { type TaskResponse, toTaskResponse } from './tasks.mapper.js';
import { TasksPolicy } from './tasks.policy.js';
import {
  type CreateTaskInput,
  createTaskSchema,
  type ListTasksQuery,
  listTasksQuerySchema,
  type UpdateTaskInput,
  updateTaskSchema,
} from './tasks.schemas.js';
import { TasksService } from './tasks.service.js';

// An `:id` that is not a UUID is a task that does not exist: 404, not 400.
const taskId = new IdParamPipe(TaskNotFoundError);

// Every route needs a verified email (403 `email_unverified` otherwise) and
// works on the tasks of the caller only.
@Controller('tasks')
@Authenticate({ verifiedEmail: true })
@Can(TasksPolicy, 'manage')
export class TasksController {
  constructor(private readonly tasks: TasksService) {}

  @Post()
  async create(
    @CurrentUser('id') userId: string,
    @Body({ schema: createTaskSchema }) body: CreateTaskInput,
  ): Promise<TaskResponse> {
    return toTaskResponse(await this.tasks.create(userId, body));
  }

  @Get()
  async list(
    @CurrentUser('id') userId: string,
    @Query({ schema: listTasksQuerySchema }) query: ListTasksQuery,
  ): Promise<Page<TaskResponse>> {
    return mapPage(await this.tasks.list(userId, query), toTaskResponse);
  }

  @Get(':id')
  async findOne(
    @CurrentUser('id') userId: string,
    @Param('id', taskId) id: string,
  ): Promise<TaskResponse> {
    return toTaskResponse(await this.tasks.findOne(userId, id));
  }

  @Patch(':id')
  async update(
    @CurrentUser('id') userId: string,
    @Param('id', taskId) id: string,
    @Body({ schema: updateTaskSchema }) body: UpdateTaskInput,
  ): Promise<TaskResponse> {
    return toTaskResponse(await this.tasks.update(userId, id, body));
  }

  @Delete(':id')
  @HttpCode(204)
  delete(
    @CurrentUser('id') userId: string,
    @Param('id', taskId) id: string,
  ): Promise<void> {
    return this.tasks.delete(userId, id);
  }
}
