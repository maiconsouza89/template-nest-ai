import Link from 'next/link';
import { ConfirmCard } from '@/components/confirm/confirm-card';
import { buttonVariants } from '@/components/ui/button';
import { type SearchParams, tokenOf } from '@/lib/search-params';
import { canRemove } from '../organization-abilities';
import { cursorsOf } from '../organization-cursors';
import {
  type Member,
  type Organization,
  organizationTabPath,
} from '../organization';
import { viewerIdOf } from '../organization-viewer';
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
  const viewerId = await viewerIdOf();
  if (!viewerId || viewerId === member.userId) return null;

  const cursors = await cursorsOf(searchParams);
  if ((await tokenOf(searchParams, 'remove')) !== member.userId) {
    return (
      <Link
        href={organizationTabPath(organization.id, 'members', {
          remove: member.userId,
          ...cursors,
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
      backHref={organizationTabPath(organization.id, 'members', cursors)}
    />
  );
}
