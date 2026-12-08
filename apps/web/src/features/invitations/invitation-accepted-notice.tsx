import { CircleCheckIcon } from 'lucide-react';
import { connection } from 'next/server';
import { Alert, AlertTitle } from '@/components/ui/alert';
import {
  INVITATION_ACCEPTED_NOTICE,
  invitationAcceptedPath,
} from '@/lib/invitation-paths';
import { hasNotice, type SearchParams } from '@/lib/search-params';
import { findOrganizationName } from './find-organization-name';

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
  const name = await findOrganizationName(
    organization,
    invitationAcceptedPath(organization),
  );
  return name ? (
    <Alert role="status">
      <CircleCheckIcon />
      <AlertTitle>Você entrou na {name}</AlertTitle>
    </Alert>
  ) : null;
}
