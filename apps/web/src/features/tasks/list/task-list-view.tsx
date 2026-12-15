import Link from 'next/link';
import {
  CircleAlertIcon,
  CircleCheckIcon,
  ListTodoIcon,
  PlusIcon,
  SearchIcon,
} from 'lucide-react';
import { cn } from 'cn';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { Badge } from '@/components/ui/badge';
import { buttonVariants } from '@/components/ui/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import {
  type Task,
  type TaskStatus,
  formatDue,
  statusLabel,
  TASK_STATUSES,
  taskPath,
} from '../task';
import { TaskPerson } from '../task-person';
import type { TaskCounts } from './count-tasks.api';
import type { TaskPage } from './list-tasks.api';
import type { TaskListNotice } from './task-list-notice';
import {
  type TaskListFilter,
  type TaskListQuery,
  taskListPath,
} from './task-list-query';
import { TaskSearch } from './task-search';

const LINK = 'underline-offset-4 hover:underline';

/** The columns of the table, with their widths, as in the design. */
export const TASK_COLUMNS = [
  ['Título', undefined],
  ['Status', 'w-30'],
  ['Responsável', 'w-35'],
  ['Prazo', 'w-40'],
  ['Autor', 'w-32.5'],
] as const;

/** The header of the table of the tasks: also the one of the skeleton. */
export function TaskTableHeader() {
  return (
    <TableHeader>
      <TableRow>
        {TASK_COLUMNS.map(([name, width]) => (
          <TableHead key={name} className={width}>
            {name}
          </TableHead>
        ))}
      </TableRow>
    </TableHeader>
  );
}

const STATUS_BADGES = {
  todo: 'outline',
  doing: 'secondary',
  done: 'default',
} as const satisfies Record<TaskStatus, string>;

/** The tasks of the page, a row each. */
function TaskTable({ items }: { items: Task[] }) {
  return (
    <Table className="table-fixed">
      <TaskTableHeader />
      <TableBody>
        {items.map(({ id, title, status, dueAt, assignee, author }) => (
          <TableRow key={id}>
            <TableCell>
              <Link
                href={taskPath(id)}
                className={`block truncate font-medium ${LINK}`}
              >
                {title}
              </Link>
            </TableCell>
            <TableCell>
              <Badge variant={STATUS_BADGES[status]}>
                {statusLabel(status)}
              </Badge>
            </TableCell>
            <TableCell>
              <TaskPerson person={assignee} empty="Sem responsável" />
            </TableCell>
            <TableCell>
              {dueAt ? (
                <time dateTime={dueAt}>{formatDue(dueAt)}</time>
              ) : (
                <span className="text-muted-foreground">—</span>
              )}
            </TableCell>
            <TableCell>
              <TaskPerson person={author} empty="Conta excluída" />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}

/** The options of the tabs: every task, then each status. */
const TAB_OPTIONS = ['all', ...TASK_STATUSES] as const;

/**
 * The tabs of the status, each a link to the list of its tasks, with how
 * many there are when `counts` came: keep the search and the order, and go
 * back to the first page.
 */
export function TaskTabs({
  status,
  q,
  sort,
  counts,
}: TaskListFilter & { counts: TaskCounts | null }) {
  return (
    <Tabs value={status ?? 'all'}>
      <TabsList>
        {TAB_OPTIONS.map((option) => (
          <TabsTrigger
            key={option}
            value={option}
            nativeButton={false}
            render={
              <Link
                href={taskListPath({
                  status: option === 'all' ? undefined : option,
                  q,
                  sort,
                })}
              />
            }
            className="px-3"
          >
            {option === 'all' ? 'Todas' : statusLabel(option)}
            {counts && ` ${counts[option]}`}
          </TabsTrigger>
        ))}
      </TabsList>
    </Tabs>
  );
}

/** The link to the creation of a task, a button. */
function NewTaskLink() {
  return (
    <Link href="/tasks/new" className={buttonVariants({ size: 'lg' })}>
      <PlusIcon data-icon="inline-start" />
      Nova tarefa
    </Link>
  );
}

/** Why the page has no task, when the organization has some. */
function NoTaskFound({ status, q, sort, cursor }: TaskListQuery) {
  if (cursor) {
    // The tasks after the cursor are gone, as when another member deleted
    // them.
    return (
      <p className="text-muted-foreground">
        Não há mais tarefas.{' '}
        <Link
          href={taskListPath({ status, q, sort })}
          className={`text-foreground ${LINK}`}
        >
          Voltar à primeira página
        </Link>
      </p>
    );
  }
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <SearchIcon />
        </EmptyMedia>
        <EmptyTitle>Nenhuma tarefa encontrada</EmptyTitle>
        {q && (
          <EmptyDescription>
            Nenhuma tarefa tem “{q}” no título.
          </EmptyDescription>
        )}
      </EmptyHeader>
      {q && (
        <EmptyContent>
          <Link
            href={taskListPath({ status, sort })}
            // Merged: the border of `outline` overrides the transparent one
            // of the base only through `cn`.
            className={cn(buttonVariants({ variant: 'outline', size: 'lg' }))}
          >
            Limpar busca
          </Link>
        </EmptyContent>
      )}
    </Empty>
  );
}

/** The organization has no task yet: an invitation to create the first. */
function FirstUse() {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyMedia variant="icon">
          <ListTodoIcon />
        </EmptyMedia>
        <EmptyTitle>Nenhuma tarefa ainda</EmptyTitle>
        <EmptyDescription>
          Crie a primeira tarefa da organização. Todos os membros veem e alteram
          as tarefas.
        </EmptyDescription>
      </EmptyHeader>
      <EmptyContent>
        <NewTaskLink />
      </EmptyContent>
    </Empty>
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
 * A page of the tasks of the organization of `organizationName`, in a
 * table: each a link to its page, with the status, the assignee, the due
 * date and the author. Above it, the tabs of the status, with how many
 * tasks each has when `counts` came, and the search; below it, the link to
 * the next page, after `cursor`, which keeps them. Without any task in the
 * organization, only the invitation to create the first. Shows the `notice`
 * of a confirmed action, when given: the links of the page leave it out.
 */
export function TaskListView({
  organizationName,
  page: { items, nextCursor },
  counts,
  notice,
  status,
  q,
  sort,
  cursor,
}: {
  organizationName: string;
  page: TaskPage;
  counts: TaskCounts | null;
  notice?: TaskListNotice | null;
} & TaskListQuery) {
  const firstUse = items.length === 0 && !status && !q && !cursor;
  return (
    <>
      <div className="flex items-center gap-3">
        <h1 className="flex-1 text-2xl font-semibold">
          Tarefas da {organizationName}
        </h1>
        {!firstUse && <NewTaskLink />}
      </div>
      {notice && <Notice {...notice} />}
      {firstUse ? (
        <FirstUse />
      ) : (
        <>
          <TaskTabs status={status} q={q} sort={sort} counts={counts} />
          <TaskSearch status={status} q={q} sort={sort} />
          {items.length === 0 ? (
            <NoTaskFound status={status} q={q} sort={sort} cursor={cursor} />
          ) : (
            <TaskTable items={items} />
          )}
          {nextCursor && (
            <Link
              href={taskListPath({ status, q, sort, cursor: nextCursor })}
              className={`self-end text-sm ${LINK}`}
            >
              Próxima página
            </Link>
          )}
        </>
      )}
    </>
  );
}
