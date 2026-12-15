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

// What a confirmed action tells after it redirects. The email of the target
// goes with the notice: it is gone from the organization, and the page shows
// it only as text.
export const MEMBER_REMOVED_NOTICE = 'member-removed';
export const ACTION_REFUSED_NOTICE = 'action-refused';

const organizationNoticePath = (
  organizationId: string,
  params: Record<string, string>,
) =>
  `/organizations/${encodeURIComponent(organizationId)}?${new URLSearchParams(params)}` as Route;

/** The organization, telling the member of `email` was removed. */
export const memberRemovedPath = (organizationId: string, email: string) =>
  organizationNoticePath(organizationId, {
    notice: MEMBER_REMOVED_NOTICE,
    email,
  });

/**
 * The organization, telling the API refused a confirmed action with the
 * problem of `problemCode`, about `email` when given.
 */
export const actionRefusedPath = (
  organizationId: string,
  problemCode: string | undefined,
  email?: string,
) =>
  organizationNoticePath(organizationId, {
    notice: ACTION_REFUSED_NOTICE,
    ...(problemCode && { problem: problemCode }),
    ...(email && { email }),
  });

export const ROLE_CHANGED_NOTICE = 'role-changed';

/** The organization, telling the role of the member of `email` changed. */
export const roleChangedPath = (organizationId: string, email: string) =>
  organizationNoticePath(organizationId, {
    notice: ROLE_CHANGED_NOTICE,
    email,
  });

// The name of the organization created goes with the notice, and the page
// shows it only as text.
export const ORGANIZATION_CREATED_NOTICE = 'organization-created';

/** The organization of `organizationId`, telling it was created as `name`. */
export const organizationCreatedPath = (organizationId: string, name: string) =>
  organizationNoticePath(organizationId, {
    notice: ORGANIZATION_CREATED_NOTICE,
    name,
  });

export const INVITATION_CANCELLED_NOTICE = 'invitation-cancelled';

/** The organization, telling the invitation of `email` was cancelled. */
export const invitationCancelledPath = (
  organizationId: string,
  email: string,
) =>
  organizationNoticePath(organizationId, {
    notice: INVITATION_CANCELLED_NOTICE,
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
