import { UserIcon } from 'lucide-react';
import {
  Empty,
  EmptyContent,
  EmptyDescription,
  EmptyHeader,
  EmptyMedia,
  EmptyTitle,
} from '@/components/ui/empty';
import type { Organization } from '../organization';
import { InvitationListItems } from './invitation-list-items';
import { InviteDialogButton } from './invite-dialog';
import { INVITATIONS_UNAVAILABLE } from './invitation-list';
import type { InvitationPage } from './list-invitations.api';

/**
 * The first page of the pending invitations of `organization`, with the
 * button "Convidar" over them, on the right: each with the menu of what
 * the viewer may do to it, in a table on a computer and in a list on a
 * phone, and "Carregar mais" below them while there are more. With none,
 * the empty state, with the button in it; when they could not be read,
 * the button and why.
 */
export function OrganizationInvitationsView({
  organization,
  page,
}: {
  organization: Organization;
  /** The first page, or `null` when the API did not give it. */
  page: InvitationPage | null;
}) {
  const invite = (
    <InviteDialogButton organization={organization} tab="invitations" />
  );
  if (page?.items.length === 0) {
    return (
      <Empty>
        <EmptyHeader>
          <EmptyMedia variant="icon">
            <UserIcon />
          </EmptyMedia>
          <EmptyTitle>Nenhum convite pendente</EmptyTitle>
          <EmptyDescription>
            Os convites aparecem aqui até serem aceitos ou vencerem.
          </EmptyDescription>
        </EmptyHeader>
        <EmptyContent>{invite}</EmptyContent>
      </Empty>
    );
  }
  return (
    <div className="flex flex-col gap-6">
      <div className="flex justify-end">{invite}</div>
      <div className="flex flex-col gap-4">
        {page ? (
          <InvitationListItems organization={organization} page={page} />
        ) : (
          <p className="text-muted-foreground">{INVITATIONS_UNAVAILABLE}</p>
        )}
      </div>
    </div>
  );
}
