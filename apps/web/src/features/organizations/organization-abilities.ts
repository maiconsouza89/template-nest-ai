import type { OrganizationRole, OrganizationTabName } from './organization';

// What the pages offer to the role of the account in an organization: the
// mirror of the `OrganizationsPolicy` of the API, which still decides.
// Only to choose what to show.

/** Whether the role may rename the organization. */
export const canRename = (role: OrganizationRole) =>
  role === 'owner' || role === 'admin';

/** Whether the role may change the role of a member, its own included. */
export const canChangeRoles = (role: OrganizationRole) => role === 'owner';

/** Whether the role may remove a member of `memberRole`: an owner, anyone; an admin, members only. */
export const canRemove = (
  role: OrganizationRole,
  memberRole: OrganizationRole,
) => role === 'owner' || (role === 'admin' && memberRole === 'member');

/** The roles the role may invite as. */
export const invitableRoles = (
  role: OrganizationRole,
): readonly Exclude<OrganizationRole, 'owner'>[] => {
  if (role === 'owner') return ['admin', 'member'];
  if (role === 'admin') return ['member'];
  return [];
};

/** Whether the role may list and cancel the pending invitations. */
export const canManageInvitations = (role: OrganizationRole) =>
  role === 'owner' || role === 'admin';

/** Whether the role may transfer the ownership and delete the organization. */
export const canManageOwnership = (role: OrganizationRole) => role === 'owner';

/** Whether the role sees the tab `tab`: only the invitations depend on it. */
export const canSeeTab = (role: OrganizationRole, tab: OrganizationTabName) =>
  tab !== 'invitations' || canManageInvitations(role);
