import Link from 'next/link';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { CircleAlertIcon } from 'lucide-react';
import { ALERT_LINK } from '@/components/feedback/alert-link';
import { PageBar } from '@/components/layout/page-bar';
import { PageBody } from '@/components/layout/page-body';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { problemCode } from '@/lib/api/problems';
import { canInvite } from '@/lib/organization-roles';
import type { SearchParams } from '@/lib/search-params';
import { readActiveOrganization } from '@/lib/session/active-organization';
import { getAuthenticatedApi } from '@/lib/session/current-user';
import { endSessionPath, loginPath } from '@/lib/session/safe-next';
import { NoOrganization } from '../no-organization';
import { taskCrumbs } from '../task-page';
import { countTasks } from './count-tasks.api';
import { listTasks } from './list-tasks.api';
import { taskListNoticeOf } from './task-list-notice';
import { taskListPath, taskListQueryOf } from './task-list-query';
import { LIST_UNAVAILABLE } from './task-pages';
import { TaskListView } from './task-list-view';

/** The page when there is no list to show: its title, and why. */
function WithoutList({ children }: { children?: React.ReactNode }) {
  return (
    <>
      <PageBar crumbs={taskCrumbs()} />
      <PageBody width="list">
        <h1 className="text-2xl font-semibold">Tarefas</h1>
        {children}
      </PageBody>
    </>
  );
}

const UNAVAILABLE = (
  <WithoutList>
    <Alert variant="destructive">
      <AlertTitle>{LIST_UNAVAILABLE}</AlertTitle>
    </Alert>
  </WithoutList>
);

/**
 * The first page of the tasks of the active organization, only the ones in
 * `?status=` when it is a status and with `?q=` in the title, in the order
 * of `?sort=`, with how many tasks each status has: asked to the API on
 * every request. The due dates are overdue or not at the instant the page
 * is built.
 */
export async function TaskList({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  await connection();
  const now = new Date();
  const params = await searchParams;
  const query = taskListQueryOf(params);
  // Where the login comes back to: the status, the search and the order.
  const path = taskListPath(query);
  // The calls are the real check of the page: without a session, or with
  // one the API refused (401), it goes to the login.
  const api = await getAuthenticatedApi();
  if (!api) redirect(loginPath(path));
  const active = await readActiveOrganization();
  switch (active.status) {
    case 'signed-out':
      redirect(endSessionPath(path));
    case 'none':
      return (
        <WithoutList>
          <NoOrganization />
        </WithoutList>
      );
    case 'choose':
      // Only the background: the modal of the layout asks which one.
      return <WithoutList />;
    case 'unavailable':
      return UNAVAILABLE;
  }

  const { organization } = active;
  const [answer, counts] = await Promise.all([
    listTasks(api, organization.id, query),
    countTasks(api, organization.id, { q: query.q }),
  ]);
  if (answer.status === 401 || counts.status === 401) {
    redirect(endSessionPath(path));
  }
  if (answer.ok) {
    return (
      <TaskListView
        organizationId={organization.id}
        organizationName={organization.name}
        canInvite={canInvite(organization.role)}
        page={answer.data}
        now={now}
        // Without the counts, the chips only lack the numbers.
        counts={counts.ok ? counts.data : null}
        notice={taskListNoticeOf(params)}
        {...query}
      />
    );
  }
  if (
    answer.status === 403 &&
    problemCode(answer.problem) === 'email_unverified'
  ) {
    return (
      <WithoutList>
        <Alert variant="destructive">
          <CircleAlertIcon />
          <AlertTitle>Confirme seu email para ver as tarefas.</AlertTitle>
          <AlertDescription>
            <Link href="/account" className={ALERT_LINK}>
              Ir para a conta
            </Link>
          </AlertDescription>
        </Alert>
      </WithoutList>
    );
  }
  return UNAVAILABLE;
}
