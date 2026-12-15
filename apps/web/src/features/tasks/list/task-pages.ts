import type { Task } from '../task';

/** What the list tells when the API did not give its tasks. */
export const LIST_UNAVAILABLE =
  'Não foi possível carregar as tarefas. Tente de novo em instantes.';

/**
 * A task in sight, with the instant its page was read: what tells whether
 * its due date passed.
 */
export interface ShownTask {
  task: Task;
  now: Date;
}

/** A page of the tasks, and the instant it was read. */
interface ReadPage {
  items: Task[];
  now: Date;
}

/** The tasks of `page`, each with the instant the page was read. */
export const shownTasksOf = ({ items, now }: ReadPage): ShownTask[] =>
  items.map((task) => ({ task, now }));

/**
 * The tasks in sight with the ones of `page` below them, each once: a task
 * already in sight, as one that moved in the order between two readings,
 * stays where it is.
 */
export function appendPage(shown: ShownTask[], page: ReadPage): ShownTask[] {
  const ids = new Set(shown.map(({ task }) => task.id));
  return [
    ...shown,
    ...shownTasksOf(page).filter(({ task }) => !ids.has(task.id)),
  ];
}
