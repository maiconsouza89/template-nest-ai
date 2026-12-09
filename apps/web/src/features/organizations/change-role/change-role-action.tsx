import Form from 'next/form';
import { ConfirmCard } from '@/components/confirm/confirm-card';
import { Button } from '@/components/ui/button';
import { type SearchParams, tokenOf } from '@/lib/search-params';
import { fetchUser } from '@/lib/session/current-user';
import { getSessionToken } from '@/lib/session/session';
import { canChangeRoles } from '../organization-abilities';
import {
  type Member,
  type Organization,
  ORGANIZATION_ROLES,
  organizationPath,
  roleLabel,
} from '../organization';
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
  // The `OrganizationDetail` checked the session. With `/users/me` down,
  // the rows only lose the action: the list still shows.
  const token = await getSessionToken();
  const viewer = token && (await fetchUser(token).catch(() => null));
  if (!viewer) return null;

  const hidden = {
    organizationId: organization.id,
    userId: member.userId,
    email: member.email,
  };
  if (viewer.id !== member.userId) {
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
  const cursors: Record<string, string> = {};
  for (const name of ['membersCursor', 'invitationsCursor']) {
    const cursor = await tokenOf(searchParams, name);
    if (cursor) cursors[name] = cursor;
  }
  const role = stepDownRoleOf(await searchParams, member.userId);
  if (role) {
    return (
      <ConfirmCard
        // From the API, not from the query: a forged link shows what it does.
        question={`Deixar de ser proprietário da ${organization.name}?`}
        action={changeRoleAction}
        hidden={{ ...hidden, role }}
        confirmLabel="Deixar de ser proprietário"
        backHref={organizationPath(organization.id, cursors)}
      />
    );
  }
  return (
    <Form
      action={organizationPath(organization.id)}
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
