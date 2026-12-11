import 'server-only';
import { type ApiAnswer, answerOf } from '@/lib/api/answer';
import type { ApiClient } from '@/lib/api/client';
import type { operations } from '@/lib/api/schema';
import type { Task } from '../task';

/** The fields of a task to change: only the ones given. */
export type TaskChanges =
  operations['TasksController_update_api_v1']['requestBody']['content']['application/json'];

const TIMEOUT_MS = 5_000;

/**
 * Changes the fields of `changes` of the task of `taskId` of the
 * organization of `organizationId`: the task changed. A 400 on each field
 * the API refuses, a 403 `email_unverified`, a 404 `task_not_found` when
 * it does not exist or is of another organization, a 409
 * `task_title_taken` when another task of the organization has the title.
 */
export const updateTask = (
  api: ApiClient,
  organizationId: string,
  taskId: string,
  changes: TaskChanges,
): Promise<ApiAnswer<Task>> =>
  answerOf(
    api.PATCH('/api/v1/organizations/{organizationId}/tasks/{id}', {
      params: { path: { organizationId, id: taskId } },
      body: changes,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }),
  );
