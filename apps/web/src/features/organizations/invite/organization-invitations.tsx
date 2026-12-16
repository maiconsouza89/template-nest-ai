import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { getAuthenticatedApi } from '@/lib/session/current-user';
import { endSessionPath } from '@/lib/session/safe-next';
import { type Organization, organizationTabPath } from '../organization';
import { listInvitations } from './list-invitations.api';
import { OrganizationInvitationsView } from './organization-invitations-view';

/**
 * The first page of the pending invitations of the organization, asked to
 * the API on every request. A cursor of an old link is left out: the next
 * pages come by "Carregar mais". Inside the `OrganizationTab`, which
 * checked the session and that the viewer sees the tab.
 */
export async function OrganizationInvitations({
  organization,
}: {
  organization: Organization;
}) {
  await connection();
  const path = organizationTabPath(organization.id, 'invitations');
  const api = await getAuthenticatedApi();
  // The call is the real check: without a session, or with one the API
  // refused (401), it goes to the login, back to the tab.
  if (!api) redirect(endSessionPath(path));
  const answer = await listInvitations(api, organization.id);
  if (answer.status === 401) redirect(endSessionPath(path));
  return (
    <OrganizationInvitationsView
      // Each reading of the first page, as after the action of a dialog,
      // drops the pages added below the old one and closes the dialogs.
      key={new Date().toISOString()}
      organization={organization}
      page={answer.ok ? answer.data : null}
    />
  );
}
