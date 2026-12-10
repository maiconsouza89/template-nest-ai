import type { Route } from 'next';
import Link from 'next/link';
import { buttonVariants } from '@/components/ui/button';
import { formatDateTime, statusLabel, taskPath } from '../task';
import type { TaskPage } from './list-tasks.api';

const LINK = 'underline-offset-4 hover:underline';

/**
 * A page of the tasks of the organization of `organizationName`: each a
 * link to its page, with the status and, when it has one, the due date.
 * Links to the creation of a task, empty or not.
 */
export function TaskListView({
  organizationName,
  page: { items },
}: {
  organizationName: string;
  page: TaskPage;
}) {
  return (
    <>
      <h1 className="text-2xl font-semibold">Tarefas da {organizationName}</h1>
      {/* The creation of a task is not a route yet. */}
      <Link
        href={'/tasks/new' as Route}
        className={`self-start ${buttonVariants()}`}
      >
        Nova tarefa
      </Link>
      {items.length === 0 ? (
        <p className="text-muted-foreground">
          Nenhuma tarefa nesta organização.
        </p>
      ) : (
        <ul className="divide-y rounded-lg border">
          {items.map(({ id, title, status, dueAt }) => (
            <li
              key={id}
              className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1 px-4 py-3"
            >
              <Link href={taskPath(id)} className={`font-medium ${LINK}`}>
                {title}
              </Link>
              <span className="flex gap-4 text-sm text-muted-foreground">
                <span>{statusLabel(status)}</span>
                {dueAt && (
                  <span>
                    Prazo: <time dateTime={dueAt}>{formatDateTime(dueAt)}</time>
                  </span>
                )}
              </span>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
