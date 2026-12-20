import type { Task } from '../task';

/**
 * The title of the page of a task: its title, broken when long. The way
 * back to the list is the breadcrumb, or `TaskBackLink` on the phone, and
 * the actions are in the bar of the page.
 */
export function TaskHeader({ task }: { task: Task }) {
  return (
    <header>
      <h1 className="text-2xl font-semibold break-words">{task.title}</h1>
    </header>
  );
}
