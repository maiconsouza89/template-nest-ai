import 'server-only';
import { type ApiAnswer, answerOf } from '@/lib/api/answer';
import type { ApiClient } from '@/lib/api/client';
import type { operations } from '@/lib/api/schema';
import type { TaskStatus } from '../task';

/** A page of the tasks of an organization, and the cursor of the next. */
export type TaskPage =
  operations['TasksController_list_api_v1']['responses'][200]['content']['application/json'];

const PAGE_SIZE = 20;
const TIMEOUT_MS = 5_000;

/**
 * The page of the tasks of the organization of `organizationId`, in the
 * order of creation: only the ones in `status`, when given, and after
 * `cursor`, the `nextCursor` of the page before; the first without it.
 */
export function listTasks(
  api: ApiClient,
  organizationId: string,
  // Left out of the URL when undefined: the API refuses an empty `status`.
  { status, cursor }: { status?: TaskStatus; cursor?: string } = {},
): Promise<ApiAnswer<TaskPage>> {
  return answerOf(
    api.GET('/api/v1/organizations/{organizationId}/tasks', {
      params: {
        path: { organizationId },
        // The order of creation, as the list showed before the API sorted
        // by `newest` by default.
        query: { limit: PAGE_SIZE, status, sort: 'oldest', cursor },
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }),
  );
}
