import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { readActiveOrganization } from '@/lib/session/active-organization';
import { getAuthenticatedApi } from '@/lib/session/current-user';
import { endSessionPath, loginPath } from '@/lib/session/safe-next';
import { NoOrganization } from '../no-organization';

const PAGE = '/tasks/new';

/**
 * The real check of the page that creates a task: without a session the
 * API accepts, it redirects to the login, which comes back. Tells why
 * there is no organization to create the task in; with one, shows nothing.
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
    default:
      // `choose` has the modal of the layout ask which one.
      return null;
  }
}
