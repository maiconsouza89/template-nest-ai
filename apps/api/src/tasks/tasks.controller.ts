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
import {
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
} from '@nestjs/swagger';
import { mapPage, type Page } from '../database/page.js';
import { z } from 'zod';
import { pageResponseSchema } from '../http/pagination.js';
import { ImageStorageService } from '../storage/image-storage.service.js';
import {
  type TaskCountsResponse,
  type TaskResponse,
  taskCountsResponseSchema,
  taskResponseSchema,
  toTaskCountsResponse,
  toTaskResponse,
} from './tasks.mapper.js';
import {
  type CreateTaskInput,
  createTaskSchema,
  type ListTasksQuery,
  listTasksQuerySchema,
  organizationIdSchema,
  type TaskCountsQuery,
  taskCountsQuerySchema,
  taskIdSchema,
  type UpdateTaskInput,
  updateTaskSchema,
} from './tasks.schemas.js';
import { TasksService } from './tasks.service.js';

// Any signed-in user with a verified email (403 `email_unverified` otherwise);
// the service decides, from their membership, which organization's tasks
// they reach (404 otherwise).
@Controller('organizations/:organizationId/tasks')
@ApiCookieAuth()
@Authenticate({ verifiedEmail: true })
@Can.Anyone()
export class TasksController {
  constructor(
    private readonly tasks: TasksService,
    private readonly images: ImageStorageService,
  ) {}

  @Post()
  @ApiCreatedResponse({
    description: 'The created task.',
    standardSchema: taskResponseSchema,
  })
  async create(
    @CurrentUser('id') userId: string,
    @Param('organizationId', { schema: organizationIdSchema })
    organizationId: string,
    @Body({ schema: createTaskSchema }) body: CreateTaskInput,
  ): Promise<TaskResponse> {
    return toTaskResponse(
      await this.tasks.create(userId, organizationId, body),
      this.images.url,
    );
  }

  @Get()
  @ApiOkResponse({
    description: 'The tasks of the organization.',
    // The cursor is opaque: not the id of the last task.
    standardSchema: pageResponseSchema(taskResponseSchema, z.string()),
  })
  async list(
    @CurrentUser('id') userId: string,
    @Param('organizationId', { schema: organizationIdSchema })
    organizationId: string,
    @Query({ schema: listTasksQuerySchema })
    { cursor, ...query }: ListTasksQuery,
  ): Promise<Page<TaskResponse>> {
    return mapPage(
      await this.tasks.list(userId, organizationId, {
        ...query,
        after: cursor,
      }),
      (task) => toTaskResponse(task, this.images.url),
    );
  }

  // Before `:id`, which would take `counts` for an id.
  @Get('counts')
  @ApiOkResponse({
    description: 'How many tasks the search finds, in all and in each status.',
    standardSchema: taskCountsResponseSchema,
  })
  async counts(
    @CurrentUser('id') userId: string,
    @Param('organizationId', { schema: organizationIdSchema })
    organizationId: string,
    @Query({ schema: taskCountsQuerySchema }) query: TaskCountsQuery,
  ): Promise<TaskCountsResponse> {
    return toTaskCountsResponse(
      await this.tasks.counts(userId, organizationId, query),
    );
  }

  @Get(':id')
  @ApiOkResponse({
    description: 'The task.',
    standardSchema: taskResponseSchema,
  })
  async findOne(
    @CurrentUser('id') userId: string,
    @Param('organizationId', { schema: organizationIdSchema })
    organizationId: string,
    @Param('id', { schema: taskIdSchema }) id: string,
  ): Promise<TaskResponse> {
    return toTaskResponse(
      await this.tasks.findOne(userId, organizationId, id),
      this.images.url,
    );
  }

  @Patch(':id')
  @ApiOkResponse({
    description: 'The task, with the changes.',
    standardSchema: taskResponseSchema,
  })
  async update(
    @CurrentUser('id') userId: string,
    @Param('organizationId', { schema: organizationIdSchema })
    organizationId: string,
    @Param('id', { schema: taskIdSchema }) id: string,
    @Body({ schema: updateTaskSchema }) body: UpdateTaskInput,
  ): Promise<TaskResponse> {
    return toTaskResponse(
      await this.tasks.update(userId, organizationId, id, body),
      this.images.url,
    );
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiNoContentResponse({ description: 'The task was deleted.' })
  delete(
    @CurrentUser('id') userId: string,
    @Param('organizationId', { schema: organizationIdSchema })
    organizationId: string,
    @Param('id', { schema: taskIdSchema }) id: string,
  ): Promise<void> {
    return this.tasks.delete(userId, organizationId, id);
  }
}
