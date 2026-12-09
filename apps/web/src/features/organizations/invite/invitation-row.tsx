import { formatDate, type Invitation, roleLabel } from '../organization';

interface InvitationRowProps {
  invitation: Invitation;
  /** The actions on the invitation the viewer may take. */
  children?: React.ReactNode;
}

/** A pending invitation of the list: to whom, as what, until when. */
export function InvitationRow({ invitation, children }: InvitationRowProps) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
      <div className="flex flex-col">
        <span className="font-medium">{invitation.email}</span>
        <span className="text-sm text-muted-foreground">
          {roleLabel(invitation.role)} · vence em{' '}
          <time dateTime={invitation.expiresAt}>
            {formatDate(invitation.expiresAt)}
          </time>
        </span>
      </div>
      {children && <div className="flex items-center gap-2">{children}</div>}
    </li>
  );
}
