import { Badge } from '@/components/ui/badge';
import { roleBadgeLabel } from '../organization';
import { MemberPerson } from './member-person';
import { JoinedAt, type MemberListProps } from './member-table';

/**
 * The members in sight, as the phone shows them: an item of two lines
 * each, the person and the menu on the first, the role and the day they
 * joined on the second.
 */
export function MemberCards({ members, viewerId, menu }: MemberListProps) {
  return (
    <ul className="flex flex-col">
      {members.map((member) => (
        <li
          key={member.userId}
          className="flex flex-col gap-1 border-b py-3 text-sm first:pt-0"
        >
          <div className="flex min-h-11 items-center gap-3 md:min-h-8">
            <span className="flex min-w-0 flex-1">
              <MemberPerson member={member} viewerId={viewerId} />
            </span>
            {menu(member)}
          </div>
          <div className="flex items-center gap-2">
            <Badge variant="outline">{roleBadgeLabel(member.role)}</Badge>
            <span>
              Desde <JoinedAt member={member} />
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
}
