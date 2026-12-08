import { CircleCheckIcon } from 'lucide-react';
import { connection } from 'next/server';
import { Alert, AlertTitle } from '@/components/ui/alert';
import {
  INVITATION_ACCEPTED_NOTICE,
  invitationAcceptedPath,
} from '@/lib/navigation';
import { hasNotice, type SearchParams } from '@/lib/search-params';
import { getAuthenticatedApi } from '@/lib/session/current-user';
import { findOrganizationName } from './find-organization-name.api';

/**
 * The success alert of the account page after an invitation was accepted:
 * "Você entrou na <organização>". The name comes from the API, for an
 * organization the account is a member of: the query string is anyone's to
 * write. Nothing otherwise, nor when the API does not answer.
 */
export async function InvitationAcceptedNotice({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const { organization } = await searchParams;
  if (
    !(await hasNotice(searchParams, INVITATION_ACCEPTED_NOTICE)) ||
    typeof organization !== 'string'
  ) {
    return null;
  }
  await connection();
  // With an access token that is due, goes to `/session/refresh`, which
  // comes back here.
  const api = await getAuthenticatedApi(invitationAcceptedPath(organization));
  const name = api && (await findOrganizationName(api, organization));
  return name ? (
    <Alert role="status">
      <CircleCheckIcon />
      <AlertTitle>Você entrou na {name}</AlertTitle>
    </Alert>
  ) : null;
}
