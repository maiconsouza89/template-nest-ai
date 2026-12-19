'use client';

import { CircleAlertIcon } from 'lucide-react';
import { useRef, useState, useTransition } from 'react';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { appendPage } from '../append-page';
import type { Member, Organization } from '../organization';
import { loadMoreMembersAction } from './actions';
import { ChangeRoleDialog } from './change-role-dialog';
import type { MemberPage } from './list-members.api';
import { memberActionsOf } from './member-actions';
import { MEMBERS_UNAVAILABLE } from './member-list-query';
import { MemberCards } from './member-cards';
import { type MemberDialogKind, MemberMenu } from './member-menu';
import { MemberTable } from './member-table';
import { RemoveMemberDialog } from './remove-member-dialog';

/** The dialog in sight, of which member; `key` new at each opening. */
interface OpenDialog {
  kind: MemberDialogKind;
  member: Member;
  open: boolean;
  key: number;
}

const userIdOf = ({ userId }: Member) => userId;

/**
 * The members in sight of `organization`, with the search `q`: the first
 * page and the ones added below it by "Carregar mais", while there are
 * more. In a table from `md` on, in a list below it. Each row has the menu
 * of what the account of `viewerId` may do to the member, and the dialog
 * of the item chosen opens over the page.
 */
export function MemberListItems({
  organization,
  viewerId,
  page,
  q,
}: {
  organization: Pick<Organization, 'id' | 'name' | 'role'>;
  viewerId: string | null;
  page: MemberPage;
  q?: string;
}) {
  const [members, setMembers] = useState<Member[]>(page.items);
  const [cursor, setCursor] = useState(page.nextCursor);
  const [failed, setFailed] = useState(false);
  const [loading, startTransition] = useTransition();
  const [dialog, setDialog] = useState<OpenDialog | null>(null);
  // Where the menus open: in the `main`, outside the table.
  const menus = useRef<HTMLDivElement>(null);

  const loadMore = (after: string) =>
    startTransition(async () => {
      // Not reached, as offline: the members in sight stay, with the alert.
      const more = await loadMoreMembersAction(organization.id, q, after).catch(
        () => undefined,
      );
      // After an await, the updates are a transition only inside another.
      startTransition(() => {
        setFailed(!more?.ok);
        if (!more?.ok) return;
        setMembers((shown) => appendPage(shown, more.items, userIdOf));
        setCursor(more.nextCursor);
      });
    });

  // Mounted again at each opening: the error of a try does not show in the next.
  const openDialog = (kind: MemberDialogKind, member: Member) =>
    setDialog((before) => ({
      kind,
      member,
      open: true,
      key: (before?.key ?? 0) + 1,
    }));
  const onOpenChange = (open: boolean) =>
    setDialog((before) => before && { ...before, open });

  const menu = (member: Member) => (
    <MemberMenu
      member={member}
      actions={memberActionsOf(organization.role, viewerId, member)}
      container={menus}
      onChoose={(kind) => openDialog(kind, member)}
    />
  );

  return (
    <>
      <div className="hidden md:block">
        <MemberTable members={members} viewerId={viewerId} menu={menu} />
      </div>
      <div className="md:hidden">
        <MemberCards members={members} viewerId={viewerId} menu={menu} />
      </div>
      <div ref={menus} />
      {failed && (
        <Alert variant="destructive">
          <CircleAlertIcon />
          <AlertTitle>{MEMBERS_UNAVAILABLE}</AlertTitle>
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
      {dialog?.kind === 'change-role' && (
        <ChangeRoleDialog
          key={dialog.key}
          organization={organization}
          member={dialog.member}
          self={dialog.member.userId === viewerId}
          open={dialog.open}
          onOpenChange={onOpenChange}
        />
      )}
      {dialog?.kind === 'remove' && (
        <RemoveMemberDialog
          key={dialog.key}
          organization={organization}
          member={dialog.member}
          open={dialog.open}
          onOpenChange={onOpenChange}
        />
      )}
    </>
  );
}
