import Link from 'next/link';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { CircleAlertIcon } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { problemCode } from '@/lib/api/problems';
import type { SearchParams } from '@/lib/search-params';
import { readActiveOrganization } from '@/lib/session/active-organization';
import { getAuthenticatedApi } from '@/lib/session/current-user';
import { endSessionPath, loginPath } from '@/lib/session/safe-next';
import { NoOrganization } from '../no-organization';
import { countTasks } from './count-tasks.api';
import { listTasks } from './list-tasks.api';
import { taskListNoticeOf } from './task-list-notice';
import { taskListPath, taskListQueryOf } from './task-list-query';
import { TaskListView } from './task-list-view';

/** The page when there is no list to show: its title, and why. */
function WithoutList({ children }: { children?: React.ReactNode }) {
  return (
    <>
      <h1 className="text-2xl font-semibold">Tarefas</h1>
      {children}
    </>
  );
}

const UNAVAILABLE = (
  <WithoutList>
    <Alert variant="destructive">
      <AlertTitle>
        Não foi possível carregar as tarefas. Tente de novo em instantes.
      </AlertTitle>
    </Alert>
  </WithoutList>
);

/**
 * The page of the tasks of the active organization of `?cursor=`, the first
 * without it, only the ones in `?status=` when it is a status and with
 * `?q=` in the title, in the order of `?sort=`, with how many tasks each
 * status has: asked to the API on every request.
 */
export async function TaskList({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  await connection();
  const params = await searchParams;
  const query = taskListQueryOf(params);
  // Where the login comes back to: the tab, the search and the order, on
  // the first page. The cursor is a task of the organization active now,
  // and a login may end in another one.
  const path = taskListPath({ ...query, cursor: undefined });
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
        organizationName={organization.name}
        page={answer.data}
        // Without the counts, the tabs only lack the numbers.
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
            <Link href="/account">Ir para a conta</Link>
          </AlertDescription>
        </Alert>
      </WithoutList>
    );
  }
  return UNAVAILABLE;
}
