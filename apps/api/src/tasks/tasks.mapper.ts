import { z } from 'zod';
import type { TaskCounts, TaskWithPeople } from './tasks.repository.js';
import {
  type ImageUrl,
  PHOTO_URL_EXAMPLE,
  personSchema,
  toPersonResponse,
} from '../users/users.mapper.js';
import { taskStatusSchema } from './tasks.schemas.js';

// The body of the responses, and the OpenAPI component `TaskResponse`; the
// type the mapper returns comes from it.
export const taskResponseSchema = z
  .object({
    id: z.uuid(),
    title: z.string(),
    description: z.string().nullable(),
    status: taskStatusSchema,
    dueAt: z.iso.datetime().nullable(),
    author: personSchema
      .nullable()
      .describe('Who created it; `null` once their account is deleted.'),
    assignee: personSchema
      .nullable()
      .describe(
        'Who does it, a member of the organization; `null` when nobody.',
      ),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
  })
  .meta({
    id: 'TaskResponse',
    example: {
      id: '0198c0de-0000-7000-8000-000000000002',
      title: 'Escrever o relatório',
      description: null,
      status: 'todo',
      dueAt: '2026-12-25T02:59:00.000Z',
      author: {
        id: '0198c0de-0000-7000-8000-000000000001',
        email: 'ana@example.com',
        name: 'Ana Souza',
        photoUrl: PHOTO_URL_EXAMPLE,
      },
      assignee: {
        id: '0198c0de-0000-7000-8000-000000000003',
        email: 'bia@example.com',
        name: null,
        photoUrl: null,
      },
      createdAt: '2026-12-01T12:00:00.000Z',
      updatedAt: '2026-12-01T12:00:00.000Z',
    },
  });
export type TaskResponse = z.infer<typeof taskResponseSchema>;

const countSchema = z.number().int().min(0);

// The OpenAPI component `TaskCountsResponse`.
export const taskCountsResponseSchema = z
  .object({
    all: countSchema,
    todo: countSchema,
    doing: countSchema,
    done: countSchema,
  })
  .meta({
    id: 'TaskCountsResponse',
    example: { all: 2, todo: 1, doing: 0, done: 1 },
  });
export type TaskCountsResponse = z.infer<typeof taskCountsResponseSchema>;

// Named fields, so a column added to the table stays out of the responses
// until it is listed here. The organization is left out: it is in the path.
export function toTaskResponse(
  task: TaskWithPeople,
  imageUrl: ImageUrl,
): TaskResponse {
  return {
    id: task.id,
    title: task.title,
    description: task.description,
    status: task.status,
    dueAt: task.dueAt?.toISOString() ?? null,
    author: task.author && toPersonResponse(task.author, imageUrl),
    assignee: task.assignee && toPersonResponse(task.assignee, imageUrl),
    createdAt: task.createdAt.toISOString(),
    updatedAt: task.updatedAt.toISOString(),
  };
}

export function toTaskCountsResponse(counts: TaskCounts): TaskCountsResponse {
  return {
    all: counts.all,
    todo: counts.todo,
    doing: counts.doing,
    done: counts.done,
  };
}
