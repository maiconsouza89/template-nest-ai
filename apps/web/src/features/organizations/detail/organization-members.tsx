import { connection } from 'next/server';
import type { SearchParams } from '@/lib/search-params';
import { getAuthenticatedApi } from '@/lib/session/current-user';
import type { Member, Organization } from '../organization';
import { cursorsOf } from '../organization-cursors';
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
  memberActions,
}: {
  organization: Organization;
  searchParams: SearchParams;
  /** The actions on a member, in their row: the page composes them. */
  memberActions?: (member: Member) => React.ReactNode;
}) {
  await connection();
  const cursor = (await cursorsOf(searchParams)).membersCursor;
  const api = await getAuthenticatedApi();
  const answer = api && (await listMembers(api, organization.id, cursor));
  if (!answer?.ok) {
    return (
      <p className="text-muted-foreground">
        Não foi possível carregar os membros.
      </p>
    );
  }
  return (
    <OrganizationMembersView
      organization={organization}
      page={answer.data}
      memberActions={memberActions}
    />
  );
}
