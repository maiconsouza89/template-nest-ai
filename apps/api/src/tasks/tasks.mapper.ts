import { z } from 'zod';
import { taskStatusSchema } from './tasks.schemas.js';
import type { Task } from './tasks.table.js';

// The body of the responses, and the OpenAPI component `TaskResponse`; the
// type the mapper returns comes from it.
export const taskResponseSchema = z
  .object({
    id: z.uuid(),
    title: z.string(),
    description: z.string().nullable(),
    status: taskStatusSchema,
    dueAt: z.iso.datetime().nullable(),
    createdBy: z
      .uuid()
      .nullable()
      .describe('The id of its author; `null` once their account is deleted.'),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
  })
  .meta({
    id: 'TaskResponse',
    example: {
      id: '0198c0de-0000-7000-8000-000000000030',
      title: 'Write the release notes',
      description: 'For the 1.2 release.',
      status: 'doing',
      dueAt: '2026-12-10T18:00:00.000Z',
      createdBy: '0198c0de-0000-7000-8000-000000000001',
      createdAt: '2026-12-01T12:00:00.000Z',
      updatedAt: '2026-12-02T09:30:00.000Z',
    },
  });
export type TaskResponse = z.infer<typeof taskResponseSchema>;

// Named fields, so a column added to the table stays out of the responses
// until it is listed here. The organization is left out: it is in the path.
export function toTaskResponse(task: Task): TaskResponse {
  return {
    id: task.id,
    title: task.title,
    description: task.description,
    status: task.status,
    dueAt: task.dueAt?.toISOString() ?? null,
    createdBy: task.createdBy,
    createdAt: task.createdAt.toISOString(),
    updatedAt: task.updatedAt.toISOString(),
  };
}
