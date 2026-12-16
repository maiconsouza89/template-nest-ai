import type { Member, OrganizationRole } from '../organization';
import { canChangeRoles, canRemove } from '../organization-abilities';

/** What the menu "⋯" of the row of a member offers. */
export interface MemberActions {
  changeRole: boolean;
  remove: boolean;
}

/**
 * What the account of `viewerId`, of `viewerRole` in the organization, may
 * do to `member` from their row. In its own row, never remove: that is
 * leaving, in the tab Zona de perigo. Without `viewerId`, as with
 * `/users/me` down, nothing: the rows only lose the menu.
 */
export function memberActionsOf(
  viewerRole: OrganizationRole,
  viewerId: string | null,
  member: Member,
): MemberActions {
  if (!viewerId) return { changeRole: false, remove: false };
  return {
    changeRole: canChangeRoles(viewerRole),
    remove: member.userId !== viewerId && canRemove(viewerRole, member.role),
  };
}
