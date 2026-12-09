import { connection } from 'next/server';
import { type SearchParams, tokenOf } from '@/lib/search-params';
import { getAuthenticatedApi } from '@/lib/session/current-user';
import type { Organization } from '../organization';
import { listMembers } from './list-members.api';
import { OrganizationMembersView } from './organization-members-view';

/**
 * The members of the organization, a page of them: the first, or the one
 * after the `membersCursor` of the URL. Inside the `OrganizationDetail`,
 * which checked the session.
 */
export async function OrganizationMembers({
  organization,
  searchParams,
}: {
  organization: Organization;
  searchParams: SearchParams;
}) {
  await connection();
  const cursor = await tokenOf(searchParams, 'membersCursor');
  const api = await getAuthenticatedApi();
  const answer =
    api && (await listMembers(api, organization.id, cursor || undefined));
  if (!answer?.ok) {
    return (
      <p className="text-muted-foreground">
        Não foi possível carregar os membros.
      </p>
    );
  }
  return (
    <OrganizationMembersView organization={organization} page={answer.data} />
  );
}
