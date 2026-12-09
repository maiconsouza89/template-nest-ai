import {
  formatDate,
  type Member,
  type Organization,
  roleLabel,
} from '../organization';

interface MemberRowProps {
  member: Member;
  /** The organization, with the role of the account that sees the row. */
  viewer: Organization;
  /** The actions on the member the viewer may take. */
  children?: React.ReactNode;
}

/** A member of the list of an organization: who, as what, since when. */
export function MemberRow({ member, children }: MemberRowProps) {
  return (
    <li className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 py-3">
      <div className="flex flex-col">
        <span className="font-medium">{member.email}</span>
        <span className="text-sm text-muted-foreground">
          {roleLabel(member.role)} · desde{' '}
          <time dateTime={member.joinedAt}>{formatDate(member.joinedAt)}</time>
        </span>
      </div>
      {children && <div className="flex items-center gap-2">{children}</div>}
    </li>
  );
}
