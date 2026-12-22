import Link from 'next/link';
import { notFound, redirect } from 'next/navigation';
import { connection } from 'next/server';
import { CircleAlertIcon } from 'lucide-react';
import { ALERT_LINK } from '@/components/feedback/alert-link';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { problemCode } from '@/lib/api/problems';
import { readActiveOrganization } from '@/lib/session/active-organization';
import { getAuthenticatedApi } from '@/lib/session/current-user';
import { endSessionPath, loginPath } from '@/lib/session/safe-next';
import { NoOrganization } from '../no-organization';
import { type Task, taskPath } from '../task';
import { findTask } from '../find-task.api';
import { TaskPagePlaceholder } from './task-page-frame';

interface TaskDetailProps {
  params: Promise<{ taskId: string }>;
  /** The sections of the page, for the task the API gave. */
  children: (task: Task) => React.ReactNode;
}

/** The page when there is no task to show: its title, and why. */
function WithoutTask({ children }: { children?: React.ReactNode }) {
  return (
    <TaskPagePlaceholder>
      <h1 className="text-3xl font-semibold">Tarefa</h1>
      {children}
    </TaskPagePlaceholder>
  );
}

const UNAVAILABLE = (
  <WithoutTask>
    <p className="text-muted-foreground">
      Não foi possível carregar a tarefa. Tente de novo em instantes.
    </p>
  </WithoutTask>
);

/**
 * The task of the URL, of the active organization, asked to the API on
 * every request, for the sections of its page: what `children` makes of it.
 * Not found, the same whether it does not exist or is of another
 * organization, one of the account included.
 */
export async function TaskDetail({ params, children }: TaskDetailProps) {
  await connection();
  const { taskId } = await params;
  const page = taskPath(taskId);
  // The calls are the real check of the page: without a session, or with
  // one the API refused (401), it goes to the login.
  const api = await getAuthenticatedApi();
  if (!api) redirect(loginPath(page));
  const active = await readActiveOrganization();
  switch (active.status) {
    case 'signed-out':
      redirect(endSessionPath(page));
    case 'none':
      return (
        <WithoutTask>
          <NoOrganization />
        </WithoutTask>
      );
    case 'choose':
      // Only the background: the modal of the layout asks which one.
      return <WithoutTask />;
    case 'unavailable':
      return UNAVAILABLE;
  }

  const answer = await findTask(api, active.organization.id, taskId);
  if (answer.status === 401) redirect(endSessionPath(page));
  // 404 for a task of another organization, 400 for an id that is not a
  // UUID.
  if (answer.status === 404 || answer.status === 400) notFound();
  if (answer.ok) return children(answer.data);
  if (
    answer.status === 403 &&
    problemCode(answer.problem) === 'email_unverified'
  ) {
    return (
      <WithoutTask>
        <Alert variant="destructive">
          <CircleAlertIcon />
          <AlertTitle>Confirme seu email para ver as tarefas.</AlertTitle>
          <AlertDescription>
            <Link href="/account" className={ALERT_LINK}>
              Ir para a conta
            </Link>
          </AlertDescription>
        </Alert>
      </WithoutTask>
    );
  }
  return UNAVAILABLE;
}
