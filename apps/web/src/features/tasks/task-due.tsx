import { formatDue, isOverdue, type Task } from './task';

/**
 * The due date of a task, as the pages show it: in red and with "Vencido"
 * next to it when it passed at `now` and the task is not done; a dash
 * with no due date.
 */
export function TaskDue({
  task,
  now,
}: {
  task: Pick<Task, 'dueAt' | 'status'>;
  now: Date;
}) {
  const { dueAt } = task;
  if (!dueAt) return <span className="text-muted-foreground">—</span>;
  if (!isOverdue(task, now)) {
    return <time dateTime={dueAt}>{formatDue(dueAt)}</time>;
  }
  return (
    <span className="text-destructive">
      <time dateTime={dueAt}>{formatDue(dueAt)}</time>{' '}
      <span className="font-medium">Vencido</span>
    </span>
  );
}
