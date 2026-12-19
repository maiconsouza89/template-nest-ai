import { Person } from '@/components/identity/person';
import { Badge } from '@/components/ui/badge';
import type { Member } from '../organization';

/**
 * The member in their row: the person, and the badge "Você" by it in the
 * row of the account of `viewerId`.
 */
export function MemberPerson({
  member,
  viewerId,
}: {
  member: Member;
  viewerId: string | null;
}) {
  return (
    <span className="flex min-w-0 items-center gap-2">
      <Person person={member} />
      {member.userId === viewerId && <Badge variant="secondary">Você</Badge>}
    </span>
  );
}
