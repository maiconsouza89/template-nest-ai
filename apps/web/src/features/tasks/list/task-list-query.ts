import type { Route } from 'next';
import type { operations } from '@/lib/api/schema';
import type { SearchParams } from '@/lib/search-params';
import { TASK_STATUSES, type TaskStatus } from '../task';

/** An order of the list, as the API takes it in `sort`. */
export type TaskSort = NonNullable<
  NonNullable<
    operations['TasksController_list_api_v1']['parameters']['query']
  >['sort']
>;

const TASK_SORTS: readonly TaskSort[] = ['newest', 'oldest', 'due'];

/** The order of the list when the URL has none: the newest first. */
export const DEFAULT_TASK_SORT: TaskSort = 'newest';

/** The longest search the API takes, in characters. */
export const MAX_SEARCH = 200;

/** Where the list of the tasks is: its tab, its search, its order and page. */
export interface TaskListQuery {
  /** Without it, the tasks of every status. */
  status?: TaskStatus;
  /** A part of the title; without it, every task. */
  q?: string;
  sort: TaskSort;
  /** The `nextCursor` of the page before; without it, the first page. */
  cursor?: string;
}

/** The value of `name` in the URL, when it comes once. */
const single = (value: string | string[] | undefined) =>
  typeof value === 'string' ? value : undefined;

/** What the tabs and the search keep of the list: all but its page. */
export type TaskListFilter = Pick<TaskListQuery, 'status' | 'q' | 'sort'>;

/**
 * The tab, the search, the order and the cursor of the list in the URL. A
 * value the API would refuse is none: a status that is not one of a task,
 * an order it does not know. The search is trimmed, and cut to the 200
 * characters the API takes.
 */
export function taskListQueryOf(query: Awaited<SearchParams>): TaskListQuery {
  // The same name many times is none of them.
  const q = single(query.q)?.trim().slice(0, MAX_SEARCH);
  return {
    status: TASK_STATUSES.find((known) => known === query.status),
    q: q || undefined,
    sort: TASK_SORTS.find((known) => known === query.sort) ?? DEFAULT_TASK_SORT,
    cursor: single(query.cursor) || undefined,
  };
}

/**
 * The list of the tasks of `status`, `q`, `sort` and after `cursor`, each
 * when given; the order left out when it is the default one.
 */
export function taskListPath({
  status,
  q,
  sort,
  cursor,
}: Partial<TaskListQuery> = {}): Route {
  const query = new URLSearchParams();
  if (status) query.set('status', status);
  if (q) query.set('q', q);
  if (sort && sort !== DEFAULT_TASK_SORT) query.set('sort', sort);
  if (cursor) query.set('cursor', cursor);
  return (query.size ? `/tasks?${query}` : '/tasks') as Route;
}
