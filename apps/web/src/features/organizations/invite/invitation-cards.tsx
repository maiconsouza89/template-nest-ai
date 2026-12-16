import { Person } from '@/components/identity/person';
import { Badge } from '@/components/ui/badge';
import { roleBadgeLabel } from '../organization';
import { ExpiresAt, type InvitationListProps } from './invitation-table';

/**
 * The invitations in sight, as the phone shows them: an item of three
 * lines each, the email and the menu on the first, the role and the day it
 * expires on the second, and who invited on the third.
 */
export function InvitationCards({ invitations, menu }: InvitationListProps) {
  return (
    <ul className="flex flex-col">
      {invitations.map((invitation) => (
        <li
          key={invitation.id}
          className="flex flex-col gap-1 border-b py-3 text-sm first:pt-0"
        >
          <div className="flex min-h-8 items-center gap-3">
            <span className="min-w-0 flex-1 truncate font-medium">
              {invitation.email}
            </span>
            {menu(invitation)}
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline">{roleBadgeLabel(invitation.role)}</Badge>
            <span>
              Vence em <ExpiresAt invitation={invitation} />
            </span>
          </div>
          <div className="flex min-w-0 items-center gap-2">
            <span className="shrink-0 text-muted-foreground">
              Convidado por
            </span>
            {/* Empty for an account deleted since: "Conta excluída" is 07-web-pessoas. */}
            {invitation.invitedBy && <Person person={invitation.invitedBy} />}
          </div>
        </li>
      ))}
    </ul>
  );
}
