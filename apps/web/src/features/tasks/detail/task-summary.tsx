import type { SearchParams } from '@/lib/search-params';
import { cn } from 'cn';
import { formatDate, formatDateTime, type Task } from '../task';
import { TaskDue } from '../task-due';
import { isEditing } from '../task-page';
import { Person } from '@/components/identity/person';
import { TaskHeader } from './task-header';
import { TaskStatusBadge } from '../task-status-badge';

/** A property of the task, its term above what the task has of it. */
function Entry({
  term,
  children,
}: {
  term: string;
  children: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-1.5">
      <dt className="text-xs text-muted-foreground">{term}</dt>
      <dd className="flex min-w-0 items-center text-sm">{children}</dd>
    </div>
  );
}

/**
 * Who created the task, in the line under its title: the name of the
 * author, or what tells an author without a name or whose account was
 * deleted. Never the email: the panel shows it, with the author.
 */
const authorOf = ({ author }: Task) =>
  author === null
    ? 'uma conta excluída'
    : (author.name ?? 'uma conta sem nome');

/**
 * The task to read, with no field of a form, in two columns: on the left,
 * its title, who created it and when, and its description; on the right, a
 * panel with its status, assignee, due date, author and when it was
 * created. In a window narrower than 900px, the panel goes under the
 * description. `now` is the instant the server builds the page, which
 * tells an overdue task.
 */
export function TaskSummaryView({ task, now }: { task: Task; now: Date }) {
  return (
    <div className="flex flex-col gap-8 min-[900px]:flex-row min-[900px]:items-start">
      <div className="flex min-w-0 flex-1 flex-col gap-3">
        <TaskHeader task={task} />
        <p className="text-sm text-muted-foreground">
          Criada por {authorOf(task)} em{' '}
          <time dateTime={task.createdAt}>{formatDate(task.createdAt)}</time>
        </p>
        {/* The line breaks as typed. */}
        <p
          data-slot="task-description"
          className={cn(
            'pt-3 text-base whitespace-pre-wrap break-words',
            !task.description && 'text-muted-foreground',
          )}
        >
          {task.description || 'Sem descrição'}
        </p>
      </div>
      <dl
        data-slot="task-properties"
        className="flex flex-col gap-4 rounded-xl border bg-card p-5 text-card-foreground min-[900px]:w-80 min-[900px]:shrink-0"
      >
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
          <Person person={task.author} />
        </Entry>
        <Entry term="Criada em">
          <time dateTime={task.createdAt}>
            {formatDateTime(task.createdAt)}
          </time>
        </Entry>
      </dl>
    </div>
  );
}

/**
 * The task to read, or only its title above its form, when the page shows
 * the form (`?edit=1`).
 */
export async function TaskSummary({
  task,
  searchParams,
}: {
  task: Task;
  searchParams: SearchParams;
}) {
  if (isEditing(await searchParams)) return <TaskHeader task={task} />;
  return <TaskSummaryView task={task} now={new Date()} />;
}
