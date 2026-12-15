import 'server-only';
import { type ApiAnswer, answerOf } from '@/lib/api/answer';
import type { ApiClient } from '@/lib/api/client';
import type { components } from '@/lib/api/schema';

/** How many tasks of an organization there are, in all and by status. */
export type TaskCounts = components['schemas']['TaskCountsResponse'];

const TIMEOUT_MS = 5_000;

/**
 * How many tasks of the organization of `organizationId` have `q` in the
 * title, every one without it: in all and by status, whatever the tab.
 */
export function countTasks(
  api: ApiClient,
  organizationId: string,
  { q }: { q?: string } = {},
): Promise<ApiAnswer<TaskCounts>> {
  return answerOf(
    api.GET('/api/v1/organizations/{organizationId}/tasks/counts', {
      params: { path: { organizationId }, query: { q } },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }),
  );
}
