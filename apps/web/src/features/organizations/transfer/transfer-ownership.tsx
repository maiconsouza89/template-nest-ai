import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { getAuthenticatedApi } from '@/lib/session/current-user';
import { endSessionPath } from '@/lib/session/safe-next';
import { type Organization, organizationTabPath } from '../organization';
import { canManageOwnership } from '../organization-abilities';
import { listTransferCandidates } from './list-transfer-candidates.api';
import { TransferOwnershipCard } from './transfer-ownership-card';

/**
 * The card of transferring the ownership, for an owner only: the members
 * that may receive it, read from the API. Inside the `OrganizationTab`,
 * which checked the session.
 */
export async function TransferOwnership({
  organization,
}: {
  organization: Organization;
}) {
  if (!canManageOwnership(organization.role)) return null;
  await connection();
  const api = await getAuthenticatedApi();
  const answer = api && (await listTransferCandidates(api, organization.id));
  // The session ended since the tab was read: the login, back to the tab.
  if (!answer || (!answer.ok && answer.status === 401)) {
    redirect(endSessionPath(organizationTabPath(organization.id, 'danger')));
  }
  return (
    <TransferOwnershipCard
      organization={organization}
      candidates={answer.ok ? answer.candidates : null}
    />
  );
}
