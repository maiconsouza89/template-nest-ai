import 'server-only';
import { type ApiAnswer, answerOf } from '@/lib/api/answer';
import type { ApiClient } from '@/lib/api/client';
import type { operations } from '@/lib/api/schema';
import type { Task } from '../task';

/** The fields of a new task: the title, and the others only when given. */
export type NewTask =
  operations['TasksController_create_api_v1']['requestBody']['content']['application/json'];

const TIMEOUT_MS = 5_000;

/**
 * Creates the task of `task` in the organization of `organizationId`, by
 * the account of `api`: the task created, its title trimmed, `todo` by
 * default. A 400 on each field the API refuses, a 403 `email_unverified`,
 * a 404 `organization_not_found` for who is not a member, a 409
 * `task_title_taken` when another task of the organization has the title,
 * a 422 `assignee_not_member` for an `assigneeId` that is not a member.
 */
export const createTask = (
  api: ApiClient,
  organizationId: string,
  task: NewTask,
): Promise<ApiAnswer<Task>> =>
  answerOf(
    api.POST('/api/v1/organizations/{organizationId}/tasks', {
      params: { path: { organizationId } },
      body: task,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }),
  );
