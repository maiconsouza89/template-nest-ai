import Form from 'next/form';
import { ConfirmCard } from '@/components/confirm/confirm-card';
import { Button } from '@/components/ui/button';
import { type SearchParams, tokenOf } from '@/lib/search-params';
import { canChangeRoles } from '../organization-abilities';
import { cursorsOf } from '../organization-cursors';
import {
  type Member,
  type Organization,
  ORGANIZATION_ROLES,
  organizationTabPath,
  roleLabel,
} from '../organization';
import { viewerIdOf } from '../organization-viewer';
import { changeRoleAction } from './actions';
import { stepDownRoleOf } from './step-down';

/** The roles, in a native list: it works without JavaScript. */
function RoleSelect({ member }: { member: Member }) {
  return (
    <select
      name="role"
      aria-label={`Papel de ${member.email}`}
      defaultValue={member.role}
      className="h-8 min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm dark:bg-input/30"
    >
      {ORGANIZATION_ROLES.map((role) => (
        <option key={role} value={role}>
          {roleLabel(role)}
        </option>
      ))}
    </select>
  );
}

const submit = (
  <Button type="submit" variant="outline" size="sm">
    Mudar papel
  </Button>
);

/**
 * The change of the role of a member, in their row, for an owner only. In
 * the row of another member, the form changes it. In the row of who sees
 * the page, the form asks first, by `?changeRole=<their userId>&role=<role>`:
 * an owner who stops being one loses what the role lets them do.
 */
export async function ChangeRoleAction({
  organization,
  member,
  searchParams,
}: {
  organization: Organization;
  member: Member;
  searchParams: SearchParams;
}) {
  if (!canChangeRoles(organization.role)) return null;
  const viewerId = await viewerIdOf();
  if (!viewerId) return null;

  const hidden = {
    organizationId: organization.id,
    userId: member.userId,
    email: member.email,
  };
  if (viewerId !== member.userId) {
    // The confirmation of their removal stands alone in the row.
    if ((await tokenOf(searchParams, 'remove')) === member.userId) return null;
    return (
      <form action={changeRoleAction} className="flex items-center gap-2">
        {Object.entries(hidden).map(([name, value]) => (
          <input key={name} type="hidden" name={name} value={value} />
        ))}
        <RoleSelect member={member} />
        {submit}
      </form>
    );
  }

  // The page keeps the pages of the lists it was in.
  const cursors = await cursorsOf(searchParams);
  const role = stepDownRoleOf(await searchParams, member.userId);
  if (role) {
    return (
      <ConfirmCard
        // From the API, not from the query: a forged link shows what it does.
        question={`Deixar de ser proprietário da ${organization.name}?`}
        action={changeRoleAction}
        hidden={{ ...hidden, role }}
        confirmLabel="Deixar de ser proprietário"
        backHref={organizationTabPath(organization.id, 'members', cursors)}
      />
    );
  }
  return (
    <Form
      action={organizationTabPath(organization.id, 'members')}
      scroll={false}
      className="flex items-center gap-2"
    >
      <input type="hidden" name="changeRole" value={member.userId} />
      {Object.entries(cursors).map(([name, value]) => (
        <input key={name} type="hidden" name={name} value={value} />
      ))}
      <RoleSelect member={member} />
      {submit}
    </Form>
  );
}
