import 'server-only';
import { type ApiAnswer, answerOf } from '@/lib/api/answer';
import type { ApiClient } from '@/lib/api/client';

const TIMEOUT_MS = 5_000;

/**
 * Deletes the task of `taskId` of the organization of `organizationId`: a
 * 204. A 403 `email_unverified`, a 404 `task_not_found` when it does not
 * exist or is of another organization.
 */
export const deleteTask = (
  api: ApiClient,
  organizationId: string,
  taskId: string,
): Promise<ApiAnswer<undefined>> =>
  answerOf(
    api.DELETE('/api/v1/organizations/{organizationId}/tasks/{id}', {
      params: { path: { organizationId, id: taskId } },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }),
  );
