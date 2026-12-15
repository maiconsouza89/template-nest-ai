import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { readActiveOrganization } from '@/lib/session/active-organization';
import { getAuthenticatedApi } from '@/lib/session/current-user';
import { endSessionPath, loginPath } from '@/lib/session/safe-next';
import { listAssignableMembers } from '../form/list-assignable-members.api';
import { NoOrganization } from '../no-organization';
import { CreateTaskForm } from './create-task-form';

const PAGE = '/tasks/new';

/**
 * The page that creates a task, past its real check: without a session the
 * API accepts, it redirects to the login, which comes back. The form, with
 * the members of the active organization to choose the assignee from, or
 * else why there is no organization to create the task in.
 */
export async function CreateTaskGate() {
  await connection();
  const api = await getAuthenticatedApi();
  if (!api) redirect(loginPath(PAGE));
  const active = await readActiveOrganization();
  switch (active.status) {
    case 'signed-out':
      redirect(endSessionPath(PAGE));
    case 'none':
      return <NoOrganization />;
    case 'unavailable':
      return (
        <p className="text-muted-foreground">
          Não foi possível carregar a organização ativa. Tente de novo em
          instantes.
        </p>
      );
    case 'choose':
      // Behind the modal of the layout, which asks which one.
      return <CreateTaskForm members={[]} />;
  }
  const answer = await listAssignableMembers(api, active.organization.id);
  if (!answer.ok && answer.status === 401) redirect(endSessionPath(PAGE));
  // Without the members, the task is still created, with no assignee.
  return <CreateTaskForm members={answer.ok ? answer.members : []} />;
}
