import type { Route } from 'next';
import type { SearchParams } from '@/lib/search-params';
import { TASK_STATUSES, type TaskStatus } from '../task';

/** Where the list of the tasks is: the status it shows, and its page. */
export interface TaskListQuery {
  /** Without it, the tasks of every status. */
  status?: TaskStatus;
  /** The `nextCursor` of the page before; without it, the first page. */
  cursor?: string;
}

/**
 * The status and the cursor of the list in the URL, only the ones there. A
 * status that is not one of a task is none: the API would refuse it.
 */
export function taskListQueryOf(query: Awaited<SearchParams>): TaskListQuery {
  // The same name many times is neither a status nor a cursor of the page.
  const { cursor } = query;
  return {
    status: TASK_STATUSES.find((known) => known === query.status),
    cursor: typeof cursor === 'string' && cursor ? cursor : undefined,
  };
}

/** The list of the tasks in `status`, when given, after `cursor`, when given. */
export function taskListPath({ status, cursor }: TaskListQuery = {}): Route {
  const query = new URLSearchParams();
  if (status) query.set('status', status);
  if (cursor) query.set('cursor', cursor);
  return (query.size ? `/tasks?${query}` : '/tasks') as Route;
}
