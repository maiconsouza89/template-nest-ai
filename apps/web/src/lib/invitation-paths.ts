import type { Route } from 'next';

// The paths of the flow of an invitation, which the pages of the account
// and of the invitation both build.

/** The page of the link of the invitation of `token`. */
export const invitationPath = (token: string) =>
  `/accept-invitation?token=${encodeURIComponent(token)}` as Route;

/** The sign-up from the invitation of `token`. */
export const invitationRegisterPath = (token: string) =>
  `/register?invitation=${encodeURIComponent(token)}` as Route;

// The success of joining an organization is told in the account page: the
// redirect carries the organization joined, whose name the API gives.
export const INVITATION_ACCEPTED_NOTICE = 'invitation-accepted';

/** The account, telling the organization of `organizationId` was joined. */
export const invitationAcceptedPath = (organizationId: string) =>
  `/account?notice=${INVITATION_ACCEPTED_NOTICE}&organization=${encodeURIComponent(organizationId)}` as Route;
