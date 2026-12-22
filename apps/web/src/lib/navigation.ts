import type { Route } from 'next';

// Every path a feature builds with a notice or a token, or that more than
// one feature builds, by the page it goes to. A success that changes the page is told in the page it goes to: the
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

/** The tabs of the area of the account, each a page of its own. */
export type AccountTabName = 'profile' | 'security' | 'danger';

// The tab Profile is the page of the account itself.
const ACCOUNT_TAB_SEGMENTS: Record<AccountTabName, string> = {
  profile: '',
  security: '/security',
  danger: '/danger',
};

/** The tab `tab` of the area of the account, with the query of `params`, if any. */
export const accountTabPath = (
  tab: AccountTabName,
  params?: Record<string, string>,
) => {
  const query = new URLSearchParams(params).toString();
  return `/account${ACCOUNT_TAB_SEGMENTS[tab]}${query ? `?${query}` : ''}` as Route;
};

export const PROFILE_SAVED_NOTICE = 'profile-saved';

/** The tab Profile, telling the profile was saved. */
export const PROFILE_SAVED_PATH = accountTabPath('profile', {
  notice: PROFILE_SAVED_NOTICE,
});

export const PHOTO_SAVED_NOTICE = 'photo-saved';

/** The tab Profile, telling the photo was saved. */
export const PHOTO_SAVED_PATH = accountTabPath('profile', {
  notice: PHOTO_SAVED_NOTICE,
});

export const PHOTO_REMOVED_NOTICE = 'photo-removed';

/** The tab Profile, telling the photo was removed. */
export const PHOTO_REMOVED_PATH = accountTabPath('profile', {
  notice: PHOTO_REMOVED_NOTICE,
});

export const PASSWORD_CHANGED_NOTICE = 'password-changed';

/** The tab Security, telling the password was changed. */
export const PASSWORD_CHANGED_PATH = accountTabPath('security', {
  notice: PASSWORD_CHANGED_NOTICE,
});

export const SESSION_ENDED_NOTICE = 'session-ended';

/** The tab Security, telling a session of another browser ended. */
export const SESSION_ENDED_PATH = accountTabPath('security', {
  notice: SESSION_ENDED_NOTICE,
});

export const OTHER_SESSIONS_ENDED_NOTICE = 'other-sessions-ended';

/** The tab Security, telling every other session ended. */
export const OTHER_SESSIONS_ENDED_PATH = accountTabPath('security', {
  notice: OTHER_SESSIONS_ENDED_NOTICE,
});

// ── /getting-started ───────────────────────────────────────────────────────

// The confirmation of the email goes to it, and the steps go from one to
// the next.

/** The steps of the getting started, in the order of the trail. */
export const GETTING_STARTED_STEPS = [
  'organization',
  'invitations',
  'task',
] as const;

export type GettingStartedStep = (typeof GETTING_STARTED_STEPS)[number];

/** The step `step` of the getting started; with none, the first step left. */
export const gettingStartedPath = (step?: GettingStartedStep) =>
  `/getting-started${step ? `?step=${step}` : ''}` as Route;

// ── /login ─────────────────────────────────────────────────────────────────

export const REGISTERED_NOTICE = 'registered';
export const PASSWORD_RESET_NOTICE = 'password-reset';

/** The login, telling the account was created and has to sign in. */
export const REGISTERED_LOGIN_PATH =
  `/login?notice=${REGISTERED_NOTICE}` as Route;

/** The login, telling the password was changed and has to sign in. */
export const PASSWORD_RESET_LOGIN_PATH =
  `/login?notice=${PASSWORD_RESET_NOTICE}` as Route;

export const ACCOUNT_DELETED_NOTICE = 'account-deleted';

/** The login, telling the account was deleted. */
export const ACCOUNT_DELETED_LOGIN_PATH =
  `/login?notice=${ACCOUNT_DELETED_NOTICE}` as Route;

// ── /organizations ─────────────────────────────────────────────────────────

// The name of the organization left goes with the notice: the account is no
// longer a member, so the page cannot ask the API for it, and shows it only
// as text.
export const LEFT_ORGANIZATION_NOTICE = 'left-organization';

/** The organizations of the account, telling the one of `name` was left. */
export const leftOrganizationPath = (name: string) =>
  `/organizations?${new URLSearchParams({ notice: LEFT_ORGANIZATION_NOTICE, name })}` as Route;

// The name of the organization deleted goes with the notice: it is gone, so
// the page cannot ask the API for it, and shows it only as text.
export const ORGANIZATION_DELETED_NOTICE = 'organization-deleted';

/** The organizations of the account, telling the one of `name` was deleted. */
export const organizationDeletedPath = (name: string) =>
  `/organizations?${new URLSearchParams({ notice: ORGANIZATION_DELETED_NOTICE, name })}` as Route;

// ── /organizations/[organizationId] ────────────────────────────────────────

/** The tabs of the area of an organization, each a page of its own. */
export type OrganizationTabName =
  'general' | 'members' | 'invitations' | 'danger';

// The tab General is the page of the organization itself.
const TAB_SEGMENTS: Record<OrganizationTabName, string> = {
  general: '',
  members: '/members',
  invitations: '/invitations',
  danger: '/danger',
};

/**
 * The tab `tab` of the area of the organization of `organizationId`, with
 * the query of `params`, if any.
 */
export const organizationTabPath = (
  organizationId: string,
  tab: OrganizationTabName,
  params?: Record<string, string>,
) => {
  const query = new URLSearchParams(params).toString();
  return `/organizations/${encodeURIComponent(organizationId)}${TAB_SEGMENTS[tab]}${query ? `?${query}` : ''}` as Route;
};

// What a confirmed action tells after it redirects, in the tab of the
// section it was in. The email of the target goes with the notice: it is
// gone from the organization, and the page shows it only as text.
export const MEMBER_REMOVED_NOTICE = 'member-removed';
export const ACTION_REFUSED_NOTICE = 'action-refused';

/** The members of the organization, telling the member of `email` was removed. */
export const memberRemovedPath = (organizationId: string, email: string) =>
  organizationTabPath(organizationId, 'members', {
    notice: MEMBER_REMOVED_NOTICE,
    email,
  });

/**
 * The tab `tab` of the organization, telling the API refused a confirmed
 * action with the problem of `problemCode`, about `email` when given. A
 * `forbidden` goes to the tab General instead: the role changed, and the
 * tab General is the one every role sees.
 */
export const actionRefusedPath = (
  organizationId: string,
  tab: OrganizationTabName,
  problemCode: string | undefined,
  email?: string,
) =>
  organizationTabPath(
    organizationId,
    problemCode === 'forbidden' ? 'general' : tab,
    {
      notice: ACTION_REFUSED_NOTICE,
      ...(problemCode && { problem: problemCode }),
      ...(email && { email }),
    },
  );

export const ROLE_CHANGED_NOTICE = 'role-changed';

/** The members of the organization, telling the role of the member of `email` changed. */
export const roleChangedPath = (organizationId: string, email: string) =>
  organizationTabPath(organizationId, 'members', {
    notice: ROLE_CHANGED_NOTICE,
    email,
  });

// The name of the organization created goes with the notice, and the page
// shows it only as text.
export const ORGANIZATION_CREATED_NOTICE = 'organization-created';

/** The organization of `organizationId`, telling it was created as `name`. */
export const organizationCreatedPath = (organizationId: string, name: string) =>
  organizationTabPath(organizationId, 'general', {
    notice: ORGANIZATION_CREATED_NOTICE,
    name,
  });

export const INVITATION_CANCELLED_NOTICE = 'invitation-cancelled';

/** The invitations of the organization, telling the one of `email` was cancelled. */
export const invitationCancelledPath = (
  organizationId: string,
  email: string,
) =>
  organizationTabPath(organizationId, 'invitations', {
    notice: INVITATION_CANCELLED_NOTICE,
    email,
  });

export const ORGANIZATION_SAVED_NOTICE = 'organization-saved';

/** The organization of `organizationId`, telling its name was saved. */
export const organizationSavedPath = (organizationId: string) =>
  organizationTabPath(organizationId, 'general', {
    notice: ORGANIZATION_SAVED_NOTICE,
  });

export const LOGO_SAVED_NOTICE = 'logo-saved';

/** The organization of `organizationId`, telling its logo was saved. */
export const logoSavedPath = (organizationId: string) =>
  organizationTabPath(organizationId, 'general', {
    notice: LOGO_SAVED_NOTICE,
  });

export const LOGO_REMOVED_NOTICE = 'logo-removed';

/** The organization of `organizationId`, telling its logo was removed. */
export const logoRemovedPath = (organizationId: string) =>
  organizationTabPath(organizationId, 'general', {
    notice: LOGO_REMOVED_NOTICE,
  });

// The email of the new owner goes with the notice, and the page shows it
// only as text.
export const OWNERSHIP_TRANSFERRED_NOTICE = 'ownership-transferred';

/** The danger zone of the organization, telling its ownership went to `email`. */
export const ownershipTransferredPath = (
  organizationId: string,
  email: string,
) =>
  organizationTabPath(organizationId, 'danger', {
    notice: OWNERSHIP_TRANSFERRED_NOTICE,
    email,
  });

// The email invited goes with the notice, and the page shows it only as
// text. The invitation is sent from a dialog of the tab Members or of the
// tab Invitations: the notice shows in the tab it was opened from.
export const INVITATION_SENT_NOTICE = 'invitation-sent';

/** The tabs an invitation is sent from. */
export type InviteTab = Extract<OrganizationTabName, 'members' | 'invitations'>;

/** The tab `tab` of the organization, telling `email` was invited. */
export const invitationSentPath = (
  organizationId: string,
  tab: InviteTab,
  email: string,
) =>
  organizationTabPath(organizationId, tab, {
    notice: INVITATION_SENT_NOTICE,
    email,
  });

export const INVITATION_RESENT_NOTICE = 'invitation-resent';

/** The invitations of the organization, telling the one of `email` was sent again. */
export const invitationResentPath = (organizationId: string, email: string) =>
  organizationTabPath(organizationId, 'invitations', {
    notice: INVITATION_RESENT_NOTICE,
    email,
  });

// ── /tasks ─────────────────────────────────────────────────────────────────

// The notices of the pages of the tasks go here, each at the end of the
// group. A plain link to a task is `taskPath()`, of the feature.

// The title of the task created goes with the notice, and the page shows it
// only as text.
export const TASK_CREATED_NOTICE = 'task-created';

/** The task of `taskId`, telling it was created as `title`. */
export const taskCreatedPath = (taskId: string, title: string) =>
  `/tasks/${encodeURIComponent(taskId)}?${new URLSearchParams({ notice: TASK_CREATED_NOTICE, title })}` as Route;

// The title of the task deleted goes with the notice: the task is gone, so
// the page cannot ask the API for it, and shows it only as text.
export const TASK_DELETED_NOTICE = 'task-deleted';

/** The tasks, telling the task of `title` was deleted. */
export const taskDeletedPath = (title: string) =>
  `/tasks?${new URLSearchParams({ notice: TASK_DELETED_NOTICE, title })}` as Route;

export const TASK_GONE_NOTICE = 'task-gone';

/** The tasks, telling the task of a confirmed action no longer exists. */
export const TASK_GONE_PATH = `/tasks?notice=${TASK_GONE_NOTICE}` as Route;

export const TASK_ACTION_REFUSED_NOTICE = 'action-refused';

/**
 * The task of `taskId`, telling the API refused a confirmed action with the
 * problem of `problemCode`.
 */
export const taskActionRefusedPath = (
  taskId: string,
  problemCode: string | undefined,
) =>
  `/tasks/${encodeURIComponent(taskId)}?${new URLSearchParams({
    notice: TASK_ACTION_REFUSED_NOTICE,
    ...(problemCode && { problem: problemCode }),
  })}` as Route;

export const TASK_SAVED_NOTICE = 'task-saved';

/** The task of `taskId`, to read, telling it was saved. */
export const taskSavedPath = (taskId: string) =>
  `/tasks/${encodeURIComponent(taskId)}?notice=${TASK_SAVED_NOTICE}` as Route;

// ── /register ──────────────────────────────────────────────────────────────

/** The sign-up from the invitation of `token`. */
export const invitationRegisterPath = (token: string) =>
  `/register?invitation=${encodeURIComponent(token)}` as Route;
