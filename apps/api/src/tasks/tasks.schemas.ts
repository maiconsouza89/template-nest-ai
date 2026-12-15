import { z } from 'zod';
import { pageQuerySchema } from '../http/pagination.js';
import { decodeTaskCursor, TASK_SORTS } from './tasks.cursor.js';
import { TASK_STATUSES } from './tasks.table.js';

export const taskIdSchema = z.uuid();
// The organization in the path; the service decides whether the caller is in it.
export const organizationIdSchema = z.uuid();
export const taskStatusSchema = z.enum(TASK_STATUSES);

const taskFields = {
  title: z.string().trim().min(1).max(200),
  description: z.string().max(2000),
  status: taskStatusSchema,
  // ISO 8601 with a time zone (`Z` or an offset), so the instant is unambiguous.
  dueAt: z.iso.datetime({ offset: true }).transform((value) => new Date(value)),
  // A member of the organization; the database refuses anyone else.
  assigneeId: z.uuid(),
};

// `z.object()` drops unknown keys: an `organizationId`, `author` or `id` in
// the body is ignored.
export const createTaskSchema = z.object({
  title: taskFields.title,
  description: taskFields.description.optional(),
  status: taskFields.status.default('todo'),
  dueAt: taskFields.dueAt.optional(),
  assigneeId: taskFields.assigneeId.optional(),
});
export type CreateTaskInput = z.infer<typeof createTaskSchema>;

// Every field may be left out. Only `assigneeId` may be `null`, which takes
// the assignee away; the others accept a missing key only. An empty change is
// refused, since it would change nothing.
export const updateTaskSchema = z
  .object({ ...taskFields, assigneeId: taskFields.assigneeId.nullable() })
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, {
    error: 'expected at least one field to change',
  });
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;

// A part of the title to look for; blank is the same as none.
const searchSchema = z
  .string()
  .trim()
  .max(200)
  .optional()
  .transform((q) => q || undefined);

export const listTasksQuerySchema = pageQuerySchema
  .extend({
    status: taskFields.status.optional(),
    q: searchSchema,
    sort: z.enum(TASK_SORTS).default('newest'),
    // The `nextCursor` of the previous page, opaque to the client.
    cursor: z
      .string()
      .optional()
      .transform((text, ctx) => {
        if (text === undefined) return undefined;
        const cursor = decodeTaskCursor(text);
        if (!cursor) {
          ctx.addIssue({ code: 'custom', message: 'invalid cursor' });
          return z.NEVER;
        }
        return cursor;
      }),
  })
  .refine((query) => !query.cursor || query.cursor.sort === query.sort, {
    error: 'expected the cursor of the same sort',
    path: ['cursor'],
  });
export type ListTasksQuery = z.infer<typeof listTasksQuerySchema>;

// The status of the list, if sent, is left out: every status is counted.
export const taskCountsQuerySchema = z.object({ q: searchSchema });
export type TaskCountsQuery = z.infer<typeof taskCountsQuerySchema>;
