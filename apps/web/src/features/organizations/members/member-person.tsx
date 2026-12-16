import { Person } from '@/components/identity/person';
import type { Member } from '../organization';

/**
 * The member in their row: the person, and "(você)" in the row of the
 * account of `viewerId`.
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
      <Person person={{ id: member.userId, email: member.email }} />
      {member.userId === viewerId && (
        <span className="shrink-0 text-muted-foreground">(você)</span>
      )}
    </span>
  );
}
