import Link from 'next/link';
import { ConfirmCard } from '@/components/confirm/confirm-card';
import { buttonVariants } from '@/components/ui/button';
import { type SearchParams, tokenOf } from '@/lib/search-params';
import { fetchUser } from '@/lib/session/current-user';
import { getSessionToken } from '@/lib/session/session';
import { canRemove } from '../organization-abilities';
import {
  type Member,
  type Organization,
  organizationPath,
} from '../organization';
import { removeMemberAction } from './actions';

/**
 * The removal of a member, in their row: the link that asks for it, or, when
 * the URL has `?remove=<their userId>`, the step that confirms it. Nothing
 * when the role of who sees the page may not remove them, nor in the row of
 * who sees it: that is leaving.
 */
export async function RemoveMemberAction({
  organization,
  member,
  searchParams,
}: {
  organization: Organization;
  member: Member;
  searchParams: SearchParams;
}) {
  if (!canRemove(organization.role, member.role)) return null;
  // The `OrganizationDetail` checked the session. With `/users/me` down,
  // the rows only lose the action: the list still shows.
  const token = await getSessionToken();
  const viewer = token && (await fetchUser(token).catch(() => null));
  if (!viewer || viewer.id === member.userId) return null;

  const membersCursor = await tokenOf(searchParams, 'membersCursor');
  const cursor = membersCursor ? { membersCursor } : undefined;
  if ((await tokenOf(searchParams, 'remove')) !== member.userId) {
    return (
      <Link
        href={organizationPath(organization.id, {
          remove: member.userId,
          ...cursor,
        })}
        scroll={false}
        className={buttonVariants({ variant: 'outline', size: 'sm' })}
      >
        Remover
      </Link>
    );
  }
  return (
    <ConfirmCard
      // From the API, not from the query: a forged link shows who it removes.
      question={`Remover ${member.email} da ${organization.name}?`}
      action={removeMemberAction}
      hidden={{
        organizationId: organization.id,
        userId: member.userId,
        email: member.email,
      }}
      confirmLabel="Remover"
      backHref={organizationPath(organization.id, cursor)}
    />
  );
}
