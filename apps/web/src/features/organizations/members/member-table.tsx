import { Badge } from '@/components/ui/badge';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { formatDate, type Member, roleBadgeLabel } from '../organization';
import { MemberPerson } from './member-person';

/** What the lists of the members are given: who, who sees them, and the menu of each. */
export interface MemberListProps {
  members: Member[];
  /** The account that sees the list; `null` when unknown. */
  viewerId: string | null;
  /** The menu "⋯" of the row of a member, if any. */
  menu: (member: Member) => React.ReactNode;
}

/** The day `member` joined, as text with its date and time. */
export function JoinedAt({ member }: { member: Member }) {
  return <time dateTime={member.joinedAt}>{formatDate(member.joinedAt)}</time>;
}

/**
 * The members in sight, a row each, as the computer shows them: the
 * person, the role, the day they joined and the menu of their actions.
 */
export function MemberTable({ members, viewerId, menu }: MemberListProps) {
  return (
    <Table className="table-fixed">
      <TableHeader>
        <TableRow>
          <TableHead>Membro</TableHead>
          <TableHead className="w-37.5">Papel</TableHead>
          <TableHead className="w-30">Desde</TableHead>
          <TableHead className="w-12.5">
            <span className="sr-only">Ações</span>
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        {members.map((member) => (
          <TableRow key={member.userId}>
            <TableCell>
              <MemberPerson member={member} viewerId={viewerId} />
            </TableCell>
            <TableCell>
              <Badge variant="outline">{roleBadgeLabel(member.role)}</Badge>
            </TableCell>
            <TableCell>
              <JoinedAt member={member} />
            </TableCell>
            <TableCell className="text-right">{menu(member)}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
}
