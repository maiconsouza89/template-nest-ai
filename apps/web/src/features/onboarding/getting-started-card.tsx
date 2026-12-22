import 'server-only';
import { cookies } from 'next/headers';
import { connection } from 'next/server';
import { readActiveOrganization } from '@/lib/session/active-organization';
import {
  GETTING_STARTED_CLOSED_COOKIE,
  closedOrganizationsOf,
} from '@/lib/session/cookie';
import { getAuthenticatedApi } from '@/lib/session/current-user';
import { closeGettingStartedAction } from './actions';
import { GettingStartedCardView } from './getting-started-card-view';
import { readGettingStartedProgress } from './read-getting-started-progress.api';

/**
 * The card of the getting started, in the sidebar: for the owner of the
 * active organization, while a step is left and the card was not closed in
 * it, in this browser. Nothing otherwise, and nothing when the API does not
 * answer. Who is not the owner, and who closed it, cost no call to the API
 * but the organizations the shell already reads.
 */
export async function GettingStartedCard() {
  await connection();
  const active = await readActiveOrganization();
  if (active.status !== 'active' || active.organization.role !== 'owner') {
    return null;
  }
  const { organization } = active;
  const closed = closedOrganizationsOf(
    (await cookies()).get(GETTING_STARTED_CLOSED_COOKIE)?.value,
  );
  if (closed.includes(organization.id)) return null;

  const api = await getAuthenticatedApi();
  if (!api) return null;
  const progress = await readGettingStartedProgress(api, organization);
  if (!progress?.next) return null;

  return (
    <GettingStartedCardView
      done={progress.done}
      next={progress.next}
      organizationId={organization.id}
      closeAction={closeGettingStartedAction}
    />
  );
}
