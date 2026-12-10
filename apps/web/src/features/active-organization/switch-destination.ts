const TASKS = '/tasks';

/**
 * Where switching the active organization leads from `pathname`, with the
 * query of `search`: from the list of the tasks, to its first page, with the
 * status of the filter (its cursor is a task of the organization before);
 * from the page of a task, or of a new one, to the list. Outside the tasks,
 * nowhere: the page only renders again.
 */
export function switchDestination(
  pathname: string,
  search: URLSearchParams,
): string | undefined {
  if (pathname === TASKS) {
    // The same name many times is no status, as for the list.
    const statuses = search.getAll('status');
    return statuses.length === 1
      ? `${TASKS}?${new URLSearchParams({ status: statuses[0] })}`
      : TASKS;
  }
  if (pathname.startsWith(`${TASKS}/`)) return TASKS;
  return undefined;
}
