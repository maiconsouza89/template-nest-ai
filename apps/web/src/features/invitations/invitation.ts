import type { Route } from 'next';
import type { components } from '@/lib/api/schema';

export type InvitationPreview =
  components['schemas']['InvitationPreviewResponse'];

// As the email of the invitation names them.
const ROLE_LABELS: Record<InvitationPreview['role'], string> = {
  admin: 'administrador',
  member: 'membro',
};

/** The role of an invitation, as the page shows it. */
export const roleLabel = (role: InvitationPreview['role']) => ROLE_LABELS[role];

/** The page of the link of the invitation of `token`. */
export const invitationPath = (token: string) =>
  `/accept-invitation?token=${encodeURIComponent(token)}` as Route;

// The success of the acceptance is told in the account page: the redirect
// carries the organization joined, whose name the API gives.
export const INVITATION_ACCEPTED_NOTICE = 'invitation-accepted';

/** The account, telling the organization of `organizationId` was joined. */
export const invitationAcceptedPath = (organizationId: string) =>
  `/account?notice=${INVITATION_ACCEPTED_NOTICE}&organization=${encodeURIComponent(organizationId)}` as Route;
