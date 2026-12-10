import Link from 'next/link';
import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { CircleAlertIcon } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { problemCode } from '@/lib/api/problems';
import { readActiveOrganization } from '@/lib/session/active-organization';
import { getAuthenticatedApi } from '@/lib/session/current-user';
import { endSessionPath, loginPath } from '@/lib/session/safe-next';
import { listTasks } from './list-tasks.api';
import { NoOrganization } from '../no-organization';
import { TaskListView } from './task-list-view';

const PATH = '/tasks';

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
 * The first page of the tasks of the active organization, asked to the API
 * on every request.
 */
export async function TaskList() {
  await connection();
  // The calls are the real check of the page: without a session, or with
  // one the API refused (401), it goes to the login.
  const api = await getAuthenticatedApi();
  if (!api) redirect(loginPath(PATH));
  const active = await readActiveOrganization();
  switch (active.status) {
    case 'signed-out':
      redirect(endSessionPath(PATH));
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
  const answer = await listTasks(api, organization.id);
  if (answer.status === 401) redirect(endSessionPath(PATH));
  if (answer.ok) {
    return (
      <TaskListView organizationName={organization.name} page={answer.data} />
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
