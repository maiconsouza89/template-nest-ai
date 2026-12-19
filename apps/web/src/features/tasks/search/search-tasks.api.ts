import 'server-only';
import { type ApiAnswer, answerOf } from '@/lib/api/answer';
import type { ApiClient } from '@/lib/api/client';
import type { operations } from '@/lib/api/schema';

/** The tasks a search found, the newest first. */
export type FoundTasks =
  operations['TasksController_list_api_v1']['responses'][200]['content']['application/json'];

/** The most tasks a search gives back: the palette shows them all. */
const LIMIT = 5;
const TIMEOUT_MS = 5_000;

/**
 * The first tasks of the organization of `organizationId` with `q` in the
 * title, the newest first: the same search of the list of the tasks.
 */
export function searchTasks(
  api: ApiClient,
  organizationId: string,
  q: string,
): Promise<ApiAnswer<FoundTasks>> {
  return answerOf(
    api.GET('/api/v1/organizations/{organizationId}/tasks', {
      params: { path: { organizationId }, query: { q, limit: LIMIT } },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }),
  );
}
