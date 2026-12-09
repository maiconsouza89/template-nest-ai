import { connection } from 'next/server';
import type { SearchParams } from '@/lib/search-params';
import { getAuthenticatedApi } from '@/lib/session/current-user';
import type { Invitation, Organization } from '../organization';
import {
  canManageInvitations,
  invitableRoles,
} from '../organization-abilities';
import { cursorsOf } from '../organization-cursors';
import { InviteForm } from './invite-form';
import { listInvitations } from './list-invitations.api';
import { OrganizationInvitationsView } from './organization-invitations-view';

interface OrganizationInvitationsProps {
  organization: Organization;
  searchParams: SearchParams;
  /** The actions on each invitation, for the viewer. */
  invitationActions?: (invitation: Invitation) => React.ReactNode;
}

/**
 * The pending invitations of the organization, a page of them: the first,
 * or the one after the `invitationsCursor` of the URL, with the form to
 * invite. Only for an owner or an admin. Inside the `OrganizationDetail`,
 * which checked the session.
 */
export async function OrganizationInvitations({
  organization,
  searchParams,
  invitationActions,
}: OrganizationInvitationsProps) {
  if (!canManageInvitations(organization.role)) return null;
  await connection();
  const cursor = (await cursorsOf(searchParams)).invitationsCursor;
  const api = await getAuthenticatedApi();
  const answer = api && (await listInvitations(api, organization.id, cursor));
  return (
    <OrganizationInvitationsView
      organization={organization}
      page={answer?.ok ? answer.data : null}
      invitationActions={invitationActions}
    >
      <InviteForm
        organizationId={organization.id}
        roles={invitableRoles(organization.role)}
      />
    </OrganizationInvitationsView>
  );
}
