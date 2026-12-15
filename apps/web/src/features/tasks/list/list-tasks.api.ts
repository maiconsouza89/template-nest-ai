import 'server-only';
import { type ApiAnswer, answerOf } from '@/lib/api/answer';
import type { ApiClient } from '@/lib/api/client';
import type { operations } from '@/lib/api/schema';
import type { TaskListQuery } from './task-list-query';

/** A page of the tasks of an organization, and the cursor of the next. */
export type TaskPage =
  operations['TasksController_list_api_v1']['responses'][200]['content']['application/json'];

const PAGE_SIZE = 20;
const TIMEOUT_MS = 5_000;

/**
 * The page of the tasks of the organization of `organizationId`: only the
 * ones in `status` and with `q` in the title, when given, in the order of
 * `sort`, the newest first without it, and after `cursor`, the `nextCursor`
 * of the page before; the first without it.
 */
export function listTasks(
  api: ApiClient,
  organizationId: string,
  // Left out of the URL when undefined: the API refuses an empty `status`.
  { status, q, sort }: Partial<TaskListQuery> = {},
  cursor?: string,
): Promise<ApiAnswer<TaskPage>> {
  return answerOf(
    api.GET('/api/v1/organizations/{organizationId}/tasks', {
      params: {
        path: { organizationId },
        query: { limit: PAGE_SIZE, status, q, sort, cursor },
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }),
  );
}
