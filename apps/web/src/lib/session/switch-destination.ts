const TASKS = '/tasks';

/** What of the query of the list of the tasks a switch keeps. */
const KEPT = ['status', 'sort'] as const;

/**
 * Where switching the active organization leads from `pathname`, with the
 * query of `search`: from the list of the tasks, to its first page, with the
 * tab (`status`) and the order (`sort`) of the list, but not its search
 * (`q`), which looked for tasks of the organization before; from the page of
 * a task, or of a new one, to the list. Outside the tasks, nowhere: the page
 * only renders again.
 */
export function switchDestination(
  pathname: string,
  search: URLSearchParams,
): string | undefined {
  if (pathname === TASKS) {
    const query = new URLSearchParams();
    for (const name of KEPT) {
      // The same name many times is none, as for the list.
      const values = search.getAll(name);
      if (values.length === 1) query.set(name, values[0]);
    }
    return query.size ? `${TASKS}?${query}` : TASKS;
  }
  if (pathname.startsWith(`${TASKS}/`)) return TASKS;
  return undefined;
}
