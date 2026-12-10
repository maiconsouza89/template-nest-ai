import type { Route } from 'next';
import Link from 'next/link';
import { CircleAlertIcon, CircleCheckIcon } from 'lucide-react';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { buttonVariants } from '@/components/ui/button';
import { formatDateTime, statusLabel, TASK_STATUSES, taskPath } from '../task';
import type { TaskPage } from './list-tasks.api';
import type { TaskListNotice } from './task-list-notice';
import { type TaskListQuery, taskListPath } from './task-list-query';

const LINK = 'underline-offset-4 hover:underline';

/** Why the page has no task: what is in the URL tells which. */
function Empty({ status, cursor }: TaskListQuery) {
  if (cursor) {
    // The tasks after the cursor are gone, as when another member deleted
    // them.
    return (
      <p className="text-muted-foreground">
        Não há mais tarefas.{' '}
        <Link
          href={taskListPath({ status })}
          className={`text-foreground ${LINK}`}
        >
          Voltar à primeira página
        </Link>
      </p>
    );
  }
  return (
    <p className="text-muted-foreground">
      {status
        ? `Nenhuma tarefa com o status ${statusLabel(status)}.`
        : 'Nenhuma tarefa nesta organização.'}
    </p>
  );
}

/** The alert of the list after a confirmed action redirected to it. */
function Notice({ variant, text }: TaskListNotice) {
  return variant === 'success' ? (
    <Alert role="status">
      <CircleCheckIcon />
      <AlertTitle>{text}</AlertTitle>
    </Alert>
  ) : (
    <Alert variant="destructive">
      <CircleAlertIcon />
      <AlertTitle>{text}</AlertTitle>
    </Alert>
  );
}

/**
 * A page of the tasks of the organization of `organizationName`: each a
 * link to its page, with the status and, when it has one, the due date.
 * The filter shows the tasks in `status`, every one without it, and goes
 * back to the first page; the link to the next page, after `cursor`, keeps
 * it. Links to the creation of a task, empty or not. Shows the `notice` of
 * a confirmed action, when given: the links of the page leave it out.
 */
export function TaskListView({
  organizationName,
  page: { items, nextCursor },
  status,
  cursor,
  notice,
}: {
  organizationName: string;
  page: TaskPage;
  notice?: TaskListNotice | null;
} & TaskListQuery) {
  return (
    <>
      <h1 className="text-2xl font-semibold">Tarefas da {organizationName}</h1>
      {notice && <Notice {...notice} />}
      {/* The creation of a task is not a route yet. */}
      <Link
        href={'/tasks/new' as Route}
        className={`self-start ${buttonVariants()}`}
      >
        Nova tarefa
      </Link>
      {/* Plain links, and no list: the only list of the page is the tasks. */}
      <nav
        aria-label="Filtrar por status"
        className="flex flex-wrap gap-x-4 gap-y-1 text-sm"
      >
        {[undefined, ...TASK_STATUSES].map((option) => (
          <Link
            key={option ?? 'all'}
            href={taskListPath({ status: option })}
            aria-current={option === status ? 'page' : undefined}
            className={`${LINK} ${
              option === status
                ? 'font-medium underline'
                : 'text-muted-foreground'
            }`}
          >
            {option ? statusLabel(option) : 'Todas'}
          </Link>
        ))}
      </nav>
      {items.length === 0 ? (
        <Empty status={status} cursor={cursor} />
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
      {nextCursor && (
        <Link
          href={taskListPath({ status, cursor: nextCursor })}
          className={`self-end text-sm ${LINK}`}
        >
          Próxima página
        </Link>
      )}
    </>
  );
}
