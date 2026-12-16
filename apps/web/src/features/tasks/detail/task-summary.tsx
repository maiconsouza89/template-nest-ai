import type { SearchParams } from '@/lib/search-params';
import { formatDateTime, type Task } from '../task';
import { TaskDue } from '../task-due';
import { isEditing } from '../task-page';
import { Person } from '@/components/identity/person';
import { TaskStatusBadge } from '../task-status-badge';

/** A term of the summary and what the task has of it. */
function Entry({
  term,
  children,
}: {
  term: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1 border-b py-3 last:border-b-0 sm:flex-row sm:items-baseline sm:gap-4">
      <dt className="shrink-0 text-sm font-medium text-muted-foreground sm:w-40">
        {term}
      </dt>
      <dd className="flex min-w-0 flex-1 items-center text-sm">{children}</dd>
    </div>
  );
}

/**
 * The task to read, with no field of a form: its status, assignee, due
 * date, author, when it was created and its description. `now` is the
 * instant the server builds the page, which tells an overdue task.
 */
export function TaskSummaryView({ task, now }: { task: Task; now: Date }) {
  return (
    <dl className="flex flex-col">
      <Entry term="Status">
        <TaskStatusBadge status={task.status} />
      </Entry>
      <Entry term="Responsável">
        <Person person={task.assignee} empty="Sem responsável" />
      </Entry>
      <Entry term="Prazo">
        <TaskDue task={task} now={now} />
      </Entry>
      <Entry term="Autor">
        <Person person={task.author} empty="Conta excluída" />
      </Entry>
      <Entry term="Criada em">
        <time dateTime={task.createdAt}>{formatDateTime(task.createdAt)}</time>
      </Entry>
      <Entry term="Descrição">
        {task.description ? (
          // The line breaks as typed.
          <p className="min-w-0 whitespace-pre-wrap break-words">
            {task.description}
          </p>
        ) : (
          <span className="text-muted-foreground">—</span>
        )}
      </Entry>
    </dl>
  );
}

/** The task to read, unless the page shows its form (`?edit=1`). */
export async function TaskSummary({
  task,
  searchParams,
}: {
  task: Task;
  searchParams: SearchParams;
}) {
  if (isEditing(await searchParams)) return null;
  return <TaskSummaryView task={task} now={new Date()} />;
}
