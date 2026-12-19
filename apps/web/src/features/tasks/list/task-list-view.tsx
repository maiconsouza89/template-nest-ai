import Link from 'next/link';
import {
  CircleAlertIcon,
  ListTodoIcon,
  PlusIcon,
  SearchIcon,
} from 'lucide-react';
import { cn } from 'cn';
import { NoticeToast } from '@/components/feedback/notice-toast';
import { PageBar } from '@/components/layout/page-bar';
import { PageBody } from '@/components/layout/page-body';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { buttonVariants } from '@/components/ui/button';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { statusLabel, TASK_STATUSES } from '../task';
import { taskCrumbs } from '../task-page';
import type { TaskCounts } from './count-tasks.api';
import type { TaskPage } from './list-tasks.api';
import { TaskListItems } from './task-list-items';
import type { TaskListNotice } from './task-list-notice';
import { type TaskListQuery, taskListPath } from './task-list-query';
import { TaskSearch } from './task-search';
import { TaskSort } from './task-sort';

/** The options of the tabs: every task, then each status. */
const TAB_OPTIONS = ['all', ...TASK_STATUSES] as const;

/**
 * The tabs of the status, each a link to the list of its tasks, with how
 * many there are when `counts` came: keep the search and the order. They
 * scroll sideways when they do not fit, as on a phone, and never down: the
 * hidden line under each tab would otherwise give the box a scrollbar.
 */
export function TaskTabs({
  status,
  q,
  sort,
  counts,
}: TaskListQuery & { counts: TaskCounts | null }) {
  return (
    <Tabs
      value={status ?? 'all'}
      className="max-w-full overflow-x-auto overflow-y-hidden"
    >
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
export function NewTaskLink() {
  return (
    <Link href="/tasks/new" className={buttonVariants({ size: 'lg' })}>
      <PlusIcon data-icon="inline-start" />
      Nova tarefa
    </Link>
  );
}

/** Why the page has no task, when the organization has some. */
function NoTaskFound({ status, q, sort }: TaskListQuery) {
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

/**
 * What the list tells after a confirmed action redirected to it: a success
 * as a toast, an error in an alert.
 */
function Notice({ variant, text }: TaskListNotice) {
  return variant === 'success' ? (
    <NoticeToast message={text} params={['notice', 'title']} />
  ) : (
    <Alert variant="destructive">
      <CircleAlertIcon />
      <AlertTitle>{text}</AlertTitle>
    </Alert>
  );
}

/** The search of the list and its order: side by side from `md` on. */
export function TaskToolbar(query: TaskListQuery) {
  return (
    <div className="flex flex-col gap-2 md:flex-row">
      <TaskSearch {...query} />
      <TaskSort {...query} />
    </div>
  );
}

/**
 * The first page of the tasks of the organization of `organizationId`, of
 * name `organizationName`,
 * read at `now`, under the bar of the page, with "Nova tarefa": each a
 * link to its page, with the status, the assignee,
 * the due date, overdue or not at `now`, and the author, in a table on a
 * computer and in a list on a phone. Above them, the tabs of the status,
 * with how many tasks each has when `counts` came, the search and the
 * order; below them, "Carregar mais", while there are more. Without any
 * task in the organization, only the invitation to create the first. Shows
 * the `notice` of a confirmed action, when given: the links of the page
 * leave it out.
 */
export function TaskListView({
  organizationId,
  organizationName,
  page,
  now,
  counts,
  notice,
  status,
  q,
  sort,
}: {
  organizationId: string;
  organizationName: string;
  page: TaskPage;
  now: Date;
  counts: TaskCounts | null;
  notice?: TaskListNotice | null;
} & TaskListQuery) {
  const firstUse = page.items.length === 0 && !status && !q;
  return (
    <>
      {/* In the first use, the invitation has its own link. */}
      <PageBar crumbs={taskCrumbs()} actions={!firstUse && <NewTaskLink />} />
      <PageBody width="list">
        <h1 className="text-2xl font-semibold">
          Tarefas da {organizationName}
        </h1>
        {notice && <Notice {...notice} />}
        {firstUse ? (
          <FirstUse />
        ) : (
          <>
            <TaskTabs status={status} q={q} sort={sort} counts={counts} />
            <TaskToolbar status={status} q={q} sort={sort} />
            {page.items.length === 0 ? (
              <NoTaskFound status={status} q={q} sort={sort} />
            ) : (
              <TaskListItems
                // Each reading of the first page, of this tab, search and
                // order or another, drops the pages added below the old one.
                key={now.toISOString()}
                page={page}
                now={now}
                filter={{ status, q, sort }}
                organizationId={organizationId}
              />
            )}
          </>
        )}
      </PageBody>
    </>
  );
}
