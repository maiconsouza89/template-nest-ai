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

const SORT_LABELS: Record<TaskSort, string> = {
  newest: 'Mais recentes',
  oldest: 'Mais antigas',
  due: 'Prazo mais próximo',
};

/** Every order of the list, in the order the menu offers them. */
export const TASK_SORTS = Object.keys(SORT_LABELS) as TaskSort[];

/** An order of the list, as the pages name it. */
export const sortLabel = (sort: TaskSort) => SORT_LABELS[sort];

/** The order of the list when the URL has none: the newest first. */
export const DEFAULT_TASK_SORT: TaskSort = 'newest';

/** The longest search the API takes, in characters. */
export const MAX_SEARCH = 200;

/**
 * Where the list of the tasks is: its tab, its search and its order. Not
 * its page: the list always opens on the first one.
 */
export interface TaskListQuery {
  /** Without it, the tasks of every status. */
  status?: TaskStatus;
  /** A part of the title; without it, every task. */
  q?: string;
  sort: TaskSort;
}

/** The value of `name` in the URL, when it comes once. */
const single = (value: string | string[] | undefined) =>
  typeof value === 'string' ? value : undefined;

/**
 * The tab, the search and the order of the list in the URL. A value the
 * API would refuse is none: a status that is not one of a task, an order it
 * does not know. The search is trimmed, and cut to the 200 characters the
 * API takes. A `cursor`, of an old link, is left out: the first page.
 */
export function taskListQueryOf(query: Awaited<SearchParams>): TaskListQuery {
  // The same name many times is none of them.
  const q = single(query.q)?.trim().slice(0, MAX_SEARCH);
  return {
    status: TASK_STATUSES.find((known) => known === query.status),
    q: q || undefined,
    sort: TASK_SORTS.find((known) => known === query.sort) ?? DEFAULT_TASK_SORT,
  };
}

/**
 * The list of the tasks of `status`, `q` and `sort`, each when given; the
 * order left out when it is the default one.
 */
export function taskListPath({
  status,
  q,
  sort,
}: Partial<TaskListQuery> = {}): Route {
  const query = new URLSearchParams();
  if (status) query.set('status', status);
  if (q) query.set('q', q);
  if (sort && sort !== DEFAULT_TASK_SORT) query.set('sort', sort);
  return (query.size ? `/tasks?${query}` : '/tasks') as Route;
}
