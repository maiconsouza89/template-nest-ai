import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import type { SearchParams } from '@/lib/search-params';
import { getAuthenticatedApi } from '@/lib/session/current-user';
import { endSessionPath } from '@/lib/session/safe-next';
import type { Organization } from '../organization';
import { viewerIdOf } from '../organization-viewer';
import { listMembers } from './list-members.api';
import {
  MEMBERS_UNAVAILABLE,
  memberSearchOf,
  membersPath,
} from './member-list-query';
import { OrganizationMembersView } from './organization-members-view';

/**
 * The first page of the members of the organization with the search `?q=`
 * of the URL, asked to the API on every request, with who sees it for the
 * menus of the rows. A cursor of an old link is left out: the next pages
 * come by "Carregar mais". Inside the `OrganizationTab`, which checked the
 * session.
 */
export async function OrganizationMembers({
  organization,
  searchParams,
  toolbarActions,
}: {
  organization: Organization;
  searchParams: SearchParams;
  /** What goes on the right of the search, as "Convidar". */
  toolbarActions?: React.ReactNode;
}) {
  await connection();
  const q = memberSearchOf(await searchParams);
  const path = membersPath(organization.id, q);
  const api = await getAuthenticatedApi();
  // The call is the real check: without a session, or with one the API
  // refused (401), it goes to the login, back to the tab with the search.
  if (!api) redirect(endSessionPath(path));
  const [answer, viewerId] = await Promise.all([
    listMembers(api, organization.id, { q }),
    viewerIdOf(),
  ]);
  if (answer.status === 401) redirect(endSessionPath(path));
  if (!answer.ok) {
    return <p className="text-muted-foreground">{MEMBERS_UNAVAILABLE}</p>;
  }
  return (
    <OrganizationMembersView
      // Each reading of the first page, as after the action of a dialog,
      // drops the pages added below the old one and closes the dialog.
      key={new Date().toISOString()}
      organization={organization}
      page={answer.data}
      viewerId={viewerId}
      q={q}
      toolbarActions={toolbarActions}
    />
  );
}
