import type { Invitation, OrganizationRole } from '../organization';
import {
  canManageInvitations,
  invitableRoles,
} from '../organization-abilities';

/** What the menu "⋯" of the row of an invitation offers. */
export interface InvitationActions {
  resend: boolean;
  cancel: boolean;
}

/**
 * What an account of `viewerRole` in the organization may do to
 * `invitation` from its row: send it again only as a role it may invite
 * as, and cancel it when it manages the invitations.
 */
export const invitationActionsOf = (
  viewerRole: OrganizationRole,
  invitation: Invitation,
): InvitationActions => ({
  resend: invitableRoles(viewerRole).includes(invitation.role),
  cancel: canManageInvitations(viewerRole),
});
