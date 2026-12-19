'use client';

import { CircleAlertIcon } from 'lucide-react';
import { unstable_rethrow } from 'next/navigation';
import { useRef, useState, useTransition } from 'react';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { GENERIC_ERROR } from '@/lib/api/problems';
import { appendPage } from '../append-page';
import type { Invitation, Organization } from '../organization';
import {
  loadMoreInvitationsAction,
  type MoreInvitations,
  resendInvitationAction,
} from './actions';
import { CancelInvitationDialog } from './cancel-invitation-dialog';
import { invitationActionsOf } from './invitation-actions';
import { InvitationCards } from './invitation-cards';
import { INVITATIONS_UNAVAILABLE } from './invitation-list';
import { InvitationMenu } from './invitation-menu';
import { InvitationTable } from './invitation-table';
import type { InvitationPage } from './list-invitations.api';

/** The dialog of the cancel in sight, of which invitation; `key` new at each opening. */
interface OpenDialog {
  invitation: Invitation;
  open: boolean;
  key: number;
}

const idOf = ({ id }: Invitation) => id;

/**
 * Whether `error`, of the call of a Server Action, is its redirect, which
 * Next carries out: not a failure to tell.
 */
function isNavigation(error: unknown) {
  try {
    unstable_rethrow(error);
    return false;
  } catch {
    return true;
  }
}

/**
 * The pending invitations in sight of `organization`: the first page and
 * the ones added below it by "Carregar mais", while there are more. In a
 * table from `md` on, in a list below it. Each row has the menu of what
 * the viewer may do to the invitation: "Reenviar" sends it again at once,
 * and "Cancelar convite" opens its dialog over the page.
 */
export function InvitationListItems({
  organization,
  page,
}: {
  organization: Pick<Organization, 'id' | 'role'>;
  page: InvitationPage;
}) {
  const [invitations, setInvitations] = useState<Invitation[]>(page.items);
  const [cursor, setCursor] = useState(page.nextCursor);
  const [failed, setFailed] = useState(false);
  const [loading, startLoading] = useTransition();
  const [resending, startResend] = useTransition();
  const [resent, setResent] = useState<string | null>(null);
  const [resendFailed, setResendFailed] = useState(false);
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  // Where the menus open: in the `main`, outside the table.
  const menus = useRef<HTMLDivElement>(null);

  const loadMore = (after: string) =>
    startLoading(async () => {
      let more: MoreInvitations | undefined;
      try {
        more = await loadMoreInvitationsAction(organization.id, after);
      } catch (error) {
        // A redirect: the tab, read again, replaces the list. Else not
        // reached, as offline: the invitations in sight stay, with the alert.
        if (isNavigation(error)) return;
      }
      // After an await, the updates are a transition only inside another.
      startLoading(() => {
        setFailed(!more?.ok);
        if (!more?.ok) return;
        setInvitations((shown) => appendPage(shown, more.items, idOf));
        setCursor(more.nextCursor);
      });
    });

  // The action redirects, which shows the tab again with the notice.
  const resend = (invitation: Invitation) => {
    setResent(invitation.id);
    setResendFailed(false);
    startResend(async () => {
      try {
        await resendInvitationAction(
          organization.id,
          invitation.email,
          invitation.role,
        );
      } catch (error) {
        // Not reached, as offline: the menus come back, with the alert. The
        // redirect of the action, a success or a refusal, is no failure.
        if (!isNavigation(error)) startResend(() => setResendFailed(true));
      }
    });
  };

  // Mounted again at each opening: the error of a try does not show in the next.
  const openDialog = (invitation: Invitation) =>
    setDialog((before) => ({
      invitation,
      open: true,
      key: (before?.key ?? 0) + 1,
    }));
  const onOpenChange = (open: boolean) =>
    setDialog((before) => before && { ...before, open });

  const menu = (invitation: Invitation) => (
    <InvitationMenu
      invitation={invitation}
      actions={invitationActionsOf(organization.role, invitation)}
      container={menus}
      disabled={resending}
      sending={resending && resent === invitation.id}
      onResend={() => resend(invitation)}
      onCancel={() => openDialog(invitation)}
    />
  );

  return (
    <>
      {resendFailed && (
        <Alert variant="destructive">
          <CircleAlertIcon />
          <AlertTitle>{GENERIC_ERROR}</AlertTitle>
        </Alert>
      )}
      <div className="hidden md:block">
        <InvitationTable invitations={invitations} menu={menu} />
      </div>
      <div className="md:hidden">
        <InvitationCards invitations={invitations} menu={menu} />
      </div>
      <div ref={menus} />
      {failed && (
        <Alert variant="destructive">
          <CircleAlertIcon />
          <AlertTitle>{INVITATIONS_UNAVAILABLE}</AlertTitle>
        </Alert>
      )}
      {cursor && (
        <Button
          variant="outline"
          size="lg"
          className="self-center max-md:h-11"
          disabled={loading}
          onClick={() => loadMore(cursor)}
        >
          {loading && <Spinner data-icon="inline-start" />}
          Carregar mais
        </Button>
      )}
      {dialog && (
        <CancelInvitationDialog
          key={dialog.key}
          organization={organization}
          invitation={dialog.invitation}
          open={dialog.open}
          onOpenChange={onOpenChange}
        />
      )}
    </>
  );
}
