import Link from 'next/link';
import {
  CircleAlertIcon,
  ListTodoIcon,
  PlusIcon,
  SearchIcon,
  UserPlusIcon,
} from 'lucide-react';
import { cn } from 'cn';
import { NoticeToast } from '@/components/feedback/notice-toast';
import { PageBar } from '@/components/layout/page-bar';
import { PageBody } from '@/components/layout/page-body';
import { StatusChips } from '@/components/navigation/status-chips';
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
import { organizationTabPath } from '@/lib/navigation';
import { statusLabel, TASK_STATUSES } from '../task';
import { taskCrumbs } from '../task-page';
import type { TaskCounts } from './count-tasks.api';
import type { TaskPage } from './list-tasks.api';
import { TaskListItems } from './task-list-items';
import { CONTROL_HEIGHT } from './task-list-look';
import type { TaskListNotice } from './task-list-notice';
import { type TaskListQuery, taskListPath } from './task-list-query';
import { TaskSearch } from './task-search';
import { TaskSort } from './task-sort';

/** The options of the chips: every task, then each status. */
const CHIP_OPTIONS = ['all', ...TASK_STATUSES] as const;

/**
 * The chips of the status, each a link to the list of its tasks, with how
 * many there are when `counts` came: keep the search and the order.
 */
export function TaskStatusChips({
  status,
  q,
  sort,
  counts,
}: TaskListQuery & { counts: TaskCounts | null }) {
  const chosen = status ?? 'all';
  return (
    <StatusChips
      label="Status das tarefas"
      chips={CHIP_OPTIONS.map((option) => ({
        href: taskListPath({
          status: option === 'all' ? undefined : option,
          q,
          sort,
        }),
        label: option === 'all' ? 'Todas' : statusLabel(option),
        count: counts?.[option],
        current: option === chosen,
      }))}
    />
  );
}

// The shadow of what floats over the page, as `shadow/floating` of the
// design: two shadows of neutral/950 at 16%.
const FLOATING =
  'fixed right-4 bottom-4 z-20 h-12 px-5 shadow-[0_2px_6px_-2px_rgb(10_10_10/0.16),0_8px_24px_-4px_rgb(10_10_10/0.16)] md:hidden';

/**
 * The link to the creation of a task, a button, "Nova tarefa" or
 * `children`: in the bar of the page, or, `floating`, at the bottom right
 * of the window, only on the phone.
 */
export function NewTaskLink({
  floating = false,
  className,
  children = 'Nova tarefa',
}: {
  floating?: boolean;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <Link
      href="/tasks/new"
      className={cn(
        buttonVariants({ size: 'lg' }),
        floating && FLOATING,
        className,
      )}
    >
      <PlusIcon data-icon="inline-start" />
      {children}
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

/**
 * The organization of `organizationId` has no task yet: an invitation to
 * create the first and, for who `canInvite`, to invite the team, by the
 * tab Membros of the organization.
 */
function FirstUse({
  organizationId,
  canInvite,
}: {
  organizationId: string;
  canInvite: boolean;
}) {
  return (
    <Empty className="px-0 py-12 md:p-12">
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
      <EmptyContent className="flex-row flex-wrap justify-center max-md:max-w-none">
        <NewTaskLink className={CONTROL_HEIGHT}>
          Criar a primeira tarefa
        </NewTaskLink>
        {canInvite && (
          <Link
            href={organizationTabPath(organizationId, 'members')}
            className={cn(
              buttonVariants({ variant: 'outline', size: 'lg' }),
              CONTROL_HEIGHT,
            )}
          >
            <UserPlusIcon data-icon="inline-start" />
            Convidar o time
          </Link>
        )}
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

/**
 * What chooses the tasks in sight: the chips of the status, with how many
 * tasks each has when `counts` came, the search and the order. In one line
 * on the computer, the order at the right, wrapping when they do not fit;
 * one under the other on the phone.
 */
export function TaskToolbar({
  counts,
  ...query
}: TaskListQuery & { counts: TaskCounts | null }) {
  return (
    <div className="flex flex-col gap-3 md:flex-row md:flex-wrap md:items-center">
      <TaskStatusChips {...query} counts={counts} />
      <TaskSearch {...query} />
      <TaskSort {...query} />
    </div>
  );
}

/**
 * The first page of the tasks of the organization of `organizationId`, of
 * name `organizationName`, read at `now`, under the bar of the page, with
 * "Nova tarefa", which floats at the bottom right on the phone: each a link
 * to its page, with the status, the assignee, the due date, overdue or not
 * at `now`, and the author, in a table on a computer and in a list on a
 * phone. Above them, the chips of the status, with how many tasks each has
 * when `counts` came, the search and the order; below them, "Carregar
 * mais", while there are more. Without any task in the organization, only
 * the invitation to create the first and, for who `canInvite`, to invite
 * the team. Shows the `notice` of a confirmed action, when given: the links
 * of the page leave it out.
 */
export function TaskListView({
  organizationId,
  organizationName,
  canInvite,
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
  canInvite: boolean;
  page: TaskPage;
  now: Date;
  counts: TaskCounts | null;
  notice?: TaskListNotice | null;
} & TaskListQuery) {
  const firstUse = page.items.length === 0 && !status && !q;
  return (
    <>
      {/* In the first use, the invitation has its own link. On the phone,
          "Nova tarefa" floats instead. */}
      <PageBar
        crumbs={taskCrumbs()}
        actions={!firstUse && <NewTaskLink />}
        phoneActions={false}
      />
      <PageBody width="list">
        <h1 className="text-2xl font-semibold">
          Tarefas da {organizationName}
        </h1>
        {notice && <Notice {...notice} />}
        {firstUse ? (
          <FirstUse organizationId={organizationId} canInvite={canInvite} />
        ) : (
          // On the phone, room at the end for the last task and "Carregar
          // mais" to scroll out from under the floating "Nova tarefa".
          <div className="flex flex-col gap-6 max-md:pb-16">
            <TaskToolbar status={status} q={q} sort={sort} counts={counts} />
            {page.items.length === 0 ? (
              <NoTaskFound status={status} q={q} sort={sort} />
            ) : (
              <TaskListItems
                // Each reading of the first page, of this status, search and
                // order or another, drops the pages added below the old one.
                key={now.toISOString()}
                page={page}
                now={now}
                filter={{ status, q, sort }}
                organizationId={organizationId}
              />
            )}
            <NewTaskLink floating />
          </div>
        )}
      </PageBody>
    </>
  );
}
