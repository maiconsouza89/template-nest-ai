import { z } from 'zod';
import { pageQuerySchema } from '../http/pagination.js';
import { TASK_STATUSES } from './tasks.table.js';

// PostgreSQL stores no NUL character in a `text` column: refuse it here, or
// the insert fails and the answer is a 500.
const text = (schema: z.ZodString) =>
  schema.refine((value) => !value.includes('\u0000'), {
    error: 'expected no NUL character',
  });

const taskFields = {
  title: text(z.string().trim().min(1).max(200)),
  description: text(z.string().max(2000)),
  status: z.enum(TASK_STATUSES),
  // ISO 8601 with a time zone (`Z` or an offset), so the instant is unambiguous.
  dueAt: z.iso.datetime({ offset: true }).transform((value) => new Date(value)),
};

// `z.object()` drops unknown keys: an `ownerId` or `id` in the body is ignored.
export const createTaskSchema = z.object({
  title: taskFields.title,
  description: taskFields.description.optional(),
  status: taskFields.status.default('todo'),
  dueAt: taskFields.dueAt.optional(),
});
export type CreateTaskInput = z.infer<typeof createTaskSchema>;

// Every field may be left out, none may be `null`: `.partial()` accepts a
// missing key only. An empty change is refused, since it would change nothing.
export const updateTaskSchema = z
  .object(taskFields)
  .partial()
  .refine((changes) => Object.keys(changes).length > 0, {
    error: 'expected at least one field to change',
  });
export type UpdateTaskInput = z.infer<typeof updateTaskSchema>;

export const listTasksQuerySchema = pageQuerySchema.extend({
  status: taskFields.status.optional(),
});
export type ListTasksQuery = z.infer<typeof listTasksQuerySchema>;
