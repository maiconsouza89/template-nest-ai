import { Person } from '@/components/identity/person';
import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatDate, type Invitation, roleBadgeLabel } from '../organization';

/** What the lists of the invitations are given: which, and the menu of each. */
export interface InvitationListProps {
  invitations: Invitation[];
  /** The menu "⋯" of the row of an invitation, if any. */
  menu: (invitation: Invitation) => React.ReactNode;
}

/** The day `invitation` expires, as text with its date and time. */
export function ExpiresAt({ invitation }: { invitation: Invitation }) {
  return (
    <time dateTime={invitation.expiresAt}>
      {formatDate(invitation.expiresAt)}
    </time>
  );
}

/**
 * The invitations in sight, a row each, as the computer shows them: the
 * email, cut with an ellipsis when it does not fit, the role, who invited,
 * the day it expires and the menu of its actions.
 */
export function InvitationTable({ invitations, menu }: InvitationListProps) {
  return (
    <Table className="table-fixed">
      <TableHeader>
        <TableRow>
          <TableHead>Email</TableHead>
          <TableHead className="w-35">Papel</TableHead>
          <TableHead className="w-50">Convidado por</TableHead>
          <TableHead className="w-27.5">Vence em</TableHead>
          <TableHead className="w-12.5">
            <span className="sr-only">Ações</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {invitations.map((invitation) => (
          <TableRow key={invitation.id}>
            <TableCell className="truncate">{invitation.email}</TableCell>
            <TableCell>
              <Badge variant="outline">{roleBadgeLabel(invitation.role)}</Badge>
            </TableCell>
            <TableCell>
              {/* Empty for an account deleted since: "Conta excluída" is 07-web-pessoas. */}
              {invitation.invitedBy && <Person person={invitation.invitedBy} />}
            </TableCell>
            <TableCell>
              <ExpiresAt invitation={invitation} />
            </TableCell>
            <TableCell className="text-right">{menu(invitation)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
