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
import { ApiBearerAuth } from '@nestjs/swagger';
import { mapPage, type Page } from '../database/page.js';
import { type TaskResponse, toTaskResponse } from './tasks.mapper.js';
import {
  type CreateTaskInput,
  createTaskSchema,
  type ListTasksQuery,
  listTasksQuerySchema,
  taskIdSchema,
  type UpdateTaskInput,
  updateTaskSchema,
} from './tasks.schemas.js';
import { TasksService } from './tasks.service.js';

// Any signed-in user with a verified email (403 `email_unverified` otherwise);
// which tasks they reach is decided by the queries, all scoped by owner.
@Controller('tasks')
@ApiBearerAuth()
@Authenticate({ verifiedEmail: true })
@Can.Anyone()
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
    @Param('id', { schema: taskIdSchema }) id: string,
  ): Promise<TaskResponse> {
    return toTaskResponse(await this.tasks.findOne(userId, id));
  }

  @Patch(':id')
  async update(
    @CurrentUser('id') userId: string,
    @Param('id', { schema: taskIdSchema }) id: string,
    @Body({ schema: updateTaskSchema }) body: UpdateTaskInput,
  ): Promise<TaskResponse> {
    return toTaskResponse(await this.tasks.update(userId, id, body));
  }

  @Delete(':id')
  @HttpCode(204)
  delete(
    @CurrentUser('id') userId: string,
    @Param('id', { schema: taskIdSchema }) id: string,
  ): Promise<void> {
    return this.tasks.delete(userId, id);
  }
}
