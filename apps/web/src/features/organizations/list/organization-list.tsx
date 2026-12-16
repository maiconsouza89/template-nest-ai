import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { Alert, AlertTitle } from '@/components/ui/alert';
import type { SearchParams } from '@/lib/search-params';
import { readActiveOrganization } from '@/lib/session/active-organization';
import { getAuthenticatedApi } from '@/lib/session/current-user';
import { endSessionPath, loginPath } from '@/lib/session/safe-next';
import { listOrganizations } from './list-organizations.api';
import { organizationListNoticeOf } from './organization-list-notice';
import { LIST_UNAVAILABLE } from './organization-pages';
import {
  OrganizationListTitle,
  OrganizationListView,
} from './organization-list-view';

const PATH = '/organizations';

/**
 * The first page of the organizations of the account, with the active one,
 * asked to the API on every request. A `?cursor=` of an old link is left
 * out: the next pages come by "Carregar mais".
 */
export async function OrganizationList({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  await connection();
  // The calls are the real check of the page: without a session, or with
  // one the API refused (401), it goes to the login.
  const api = await getAuthenticatedApi();
  if (!api) redirect(loginPath(PATH));
  const [answer, active, query] = await Promise.all([
    listOrganizations(api),
    readActiveOrganization(),
    searchParams,
  ]);
  if (answer.status === 401 || active.status === 'signed-out') {
    redirect(endSessionPath(PATH));
  }
  if (!answer.ok) {
    return (
      <>
        <OrganizationListTitle />
        <Alert variant="destructive">
          <AlertTitle>{LIST_UNAVAILABLE}</AlertTitle>
        </Alert>
      </>
    );
  }
  return (
    <OrganizationListView
      // Each reading of the first page, as after a `refresh()`, drops the
      // pages added below the old one.
      key={new Date().toISOString()}
      page={answer.data}
      activeId={active.status === 'active' ? active.organization.id : undefined}
      notice={organizationListNoticeOf(query)}
    />
  );
}
