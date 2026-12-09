import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { CircleCheckIcon } from 'lucide-react';
import { Alert, AlertTitle } from '@/components/ui/alert';
import type { SearchParams } from '@/lib/search-params';
import {
  getAuthenticatedApi,
  getCurrentUser,
} from '@/lib/session/current-user';
import { endSessionPath, loginPath } from '@/lib/session/safe-next';
import { leftNoticeOf } from './left-notice';
import { listOrganizations } from './list-organizations.api';
import { OrganizationListView } from './organization-list-view';

const PATH = '/organizations';

/**
 * The page of the organizations of the account of `?cursor=`, the first
 * without it, asked to the API on every request.
 */
export async function OrganizationList({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  await connection();
  const api = await getAuthenticatedApi();
  if (!api) redirect(loginPath(PATH));
  const query = await searchParams;
  const { cursor } = query;
  const after = typeof cursor === 'string' ? cursor : undefined;

  // `getCurrentUser()` is the real check of the page: without a session the
  // API accepts, it redirects to the login. The list goes along with it.
  const [, answer] = await Promise.all([
    getCurrentUser(PATH),
    listOrganizations(api, after),
  ]);
  if (answer.status === 401) redirect(endSessionPath(PATH));
  if (!answer.ok) {
    return (
      <Alert variant="destructive">
        <AlertTitle>
          Não foi possível carregar as organizações. Tente de novo em instantes.
        </AlertTitle>
      </Alert>
    );
  }
  const left = leftNoticeOf(query);
  return (
    <>
      {left && (
        <Alert role="status">
          <CircleCheckIcon />
          <AlertTitle>{left}</AlertTitle>
        </Alert>
      )}
      <OrganizationListView
        page={answer.data}
        isFirstPage={after === undefined}
      />
    </>
  );
}
