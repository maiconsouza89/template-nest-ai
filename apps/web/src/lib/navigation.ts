import type { Route } from 'next';

// Every path a feature builds with a notice or a token, by the page it goes
// to. A success that changes the page is told in the page it goes to: the
// redirect carries which one in the query string, as `?notice=<name>`. The
// account checks it with `hasNotice()`; the login looks it up in the
// `NOTICES` of `login-notice.tsx`. A plain link stays where it is used.

// ── /accept-invitation ─────────────────────────────────────────────────────

/** The page of the link of the invitation of `token`. */
export const invitationPath = (token: string) =>
  `/accept-invitation?token=${encodeURIComponent(token)}` as Route;

// ── /account ───────────────────────────────────────────────────────────────

export const EMAIL_VERIFIED_NOTICE = 'email-verified';

/** The account, telling its email was confirmed. */
export const EMAIL_VERIFIED_ACCOUNT_PATH =
  `/account?notice=${EMAIL_VERIFIED_NOTICE}` as Route;

// The organization joined goes with the notice: its name comes from the API.
export const INVITATION_ACCEPTED_NOTICE = 'invitation-accepted';

/** The account, telling the organization of `organizationId` was joined. */
export const invitationAcceptedPath = (organizationId: string) =>
  `/account?notice=${INVITATION_ACCEPTED_NOTICE}&organization=${encodeURIComponent(organizationId)}` as Route;

// ── /login ─────────────────────────────────────────────────────────────────

export const REGISTERED_NOTICE = 'registered';
export const PASSWORD_RESET_NOTICE = 'password-reset';

/** The login, telling the account was created and has to sign in. */
export const REGISTERED_LOGIN_PATH =
  `/login?notice=${REGISTERED_NOTICE}` as Route;

/** The login, telling the password was changed and has to sign in. */
export const PASSWORD_RESET_LOGIN_PATH =
  `/login?notice=${PASSWORD_RESET_NOTICE}` as Route;

// ── /register ──────────────────────────────────────────────────────────────

/** The sign-up from the invitation of `token`. */
export const invitationRegisterPath = (token: string) =>
  `/register?invitation=${encodeURIComponent(token)}` as Route;
