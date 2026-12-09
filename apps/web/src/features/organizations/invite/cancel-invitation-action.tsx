import Link from 'next/link';
import { ConfirmCard } from '@/components/confirm/confirm-card';
import { buttonVariants } from '@/components/ui/button';
import { type SearchParams, tokenOf } from '@/lib/search-params';
import {
  type Invitation,
  type Organization,
  organizationPath,
} from '../organization';
import { canManageInvitations } from '../organization-abilities';
import { cancelInvitationAction } from './actions';

/**
 * The cancel of a pending invitation, in its row: the link that asks for
 * it, or, when the URL has `?cancelInvitation=<its id>`, the step that
 * confirms it. Nothing when the role of who sees the page may not.
 */
export async function CancelInvitationAction({
  organization,
  invitation,
  searchParams,
}: {
  organization: Organization;
  invitation: Invitation;
  searchParams: SearchParams;
}) {
  if (!canManageInvitations(organization.role)) return null;

  const membersCursor = await tokenOf(searchParams, 'membersCursor');
  const invitationsCursor = await tokenOf(searchParams, 'invitationsCursor');
  const cursors =
    membersCursor || invitationsCursor
      ? {
          ...(membersCursor && { membersCursor }),
          ...(invitationsCursor && { invitationsCursor }),
        }
      : undefined;
  if ((await tokenOf(searchParams, 'cancelInvitation')) !== invitation.id) {
    return (
      <Link
        href={organizationPath(organization.id, {
          cancelInvitation: invitation.id,
          ...cursors,
        })}
        scroll={false}
        className={buttonVariants({ variant: 'outline', size: 'sm' })}
      >
        Cancelar
      </Link>
    );
  }
  return (
    <ConfirmCard
      // From the API, not from the query: a forged link shows what it cancels.
      question={`Cancelar o convite para ${invitation.email}?`}
      action={cancelInvitationAction}
      hidden={{
        organizationId: organization.id,
        invitationId: invitation.id,
        email: invitation.email,
      }}
      confirmLabel="Cancelar convite"
      backHref={organizationPath(organization.id, cursors)}
    />
  );
}
