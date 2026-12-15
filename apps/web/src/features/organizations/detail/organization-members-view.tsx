import Link from 'next/link';
import {
  type Member,
  type Organization,
  organizationTabPath,
} from '../organization';
import type { MemberPage } from './list-members.api';
import { MemberRow } from './member-row';

const HEADING_ID = 'organization-members';

/** The members of a page of them, and the link to the next one. */
export function OrganizationMembersView({
  organization,
  page,
  memberActions,
}: {
  organization: Organization;
  page: MemberPage;
  /** The actions on a member, in their row: the page composes them. */
  memberActions?: (member: Member) => React.ReactNode;
}) {
  return (
    <section aria-labelledby={HEADING_ID} className="flex flex-col gap-2">
      <h2 id={HEADING_ID} className="text-xl font-semibold">
        Membros
      </h2>
      <ul className="divide-y">
        {page.items.map((member) => (
          <MemberRow key={member.userId} member={member} viewer={organization}>
            {memberActions?.(member)}
          </MemberRow>
        ))}
      </ul>
      {page.nextCursor && (
        <Link
          href={organizationTabPath(organization.id, 'members', {
            membersCursor: page.nextCursor,
          })}
          className="self-start underline"
        >
          Mais membros
        </Link>
      )}
    </section>
  );
}
