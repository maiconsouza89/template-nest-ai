import 'server-only';
import { type ApiAnswer, answerOf } from '@/lib/api/answer';
import type { ApiClient } from '@/lib/api/client';
import type { Task } from './task';

const TIMEOUT_MS = 5_000;

/**
 * The task of `taskId` of the organization of `organizationId`. A 404
 * `task_not_found` when it does not exist or is of another organization; a
 * 400 when the id is not a UUID; a 403 `email_unverified`.
 */
export const findTask = (
  api: ApiClient,
  organizationId: string,
  taskId: string,
): Promise<ApiAnswer<Task>> =>
  answerOf(
    api.GET('/api/v1/organizations/{organizationId}/tasks/{id}', {
      params: { path: { organizationId, id: taskId } },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }),
  );
