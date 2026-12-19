import { createHash, randomBytes, randomUUID } from 'node:crypto';
import {
  createServer,
  type IncomingHttpHeaders,
  type IncomingMessage,
  type Server,
} from 'node:http';
import type { AddressInfo } from 'node:net';
import type { components, operations } from '../src/lib/api/schema';

// A stand-in for the API, for the tests of the web. It answers the routes the
// web calls with the bodies of the API, typed by the generated schema:
//   GET  /health, /ready        the probes;
//   POST /api/v1/auth/register  a new account, its email not verified, and
//                               the verification email of it; or, with an
//                               invitation token, a member of Acme, its
//                               email verified, and no email;
//                               (02-api-nome) `name` required, 1 to 100
//                               characters trimmed;
//                               (06-web-cadastro) without an invitation
//                               token, the account owns an organization of
//                               `organizationName`, or "Minha organização",
//                               as the API;
//   POST /api/v1/auth/login     the account, and the cookie of a new session
//                               in `Set-Cookie`; the session of the request
//                               ends;
//                               (09-web-seguranca) the session keeps the
//                               `User-Agent` of the request;
//   POST /api/v1/auth/logout    ends the session of the cookie;
//   POST /api/v1/auth/email/verify        verifies the email of the account
//                               of a token of an email, once;
//   POST /api/v1/auth/email/verification  another verification email, which
//                               replaces the ones before: 3 for each account;
//   POST /api/v1/auth/password/forgot  a reset email, to an account that
//                               exists: 5 links, then 429;
//   POST /api/v1/auth/password/reset   sets the password of the account of a
//                               token of an email, once, ends its sessions
//                               and sends the email that tells it;
//   GET  /api/v1/users/me       the account of the session of the cookie;
//                               (02-api-nome) with its `name`, `null` for
//                               one without, as every person answered: the
//                               members, the author and the assignee of the
//                               tasks, and who sent an invitation;
//                               (02-api-foto) and with `"photoUrl": null`,
//                               as every person answered; every
//                               organization with `"logoUrl": null`. No
//                               route sends a photo or a logo;
//                               (05-web-avatar) the ones `PATCH /__accounts`
//                               and `PATCH /__organizations` give, in place
//                               of `null`;
//   PUT  /api/v1/users/me/photo (06-web-foto) the `image` of a
//                               `multipart/form-data` body becomes the last
//                               image received, and the account gets a new
//                               `photoUrl` under `/__images/`: 200 with the
//                               account; 400 without the field; 403
//                               email_unverified for an account not
//                               verified; then what `/__uploads/next` asked
//                               for. The bytes are not decoded: the API
//                               checks them, the fake only keeps them;
//   DELETE /api/v1/users/me/photo  (06-web-foto) the account has no photo:
//                               204, also without one; 403 email_unverified
//                               for an account not verified;
//   PATCH /api/v1/users/me      (02-api-nome) `{ name }` names the account
//                               of the session, trimmed: 400 for a blank
//                               one or one over 100 characters;
//   POST /api/v1/users/me/password  (03-api-senha) with the current
//                               password of the account, sets the new one:
//                               204, the session of the request under a new
//                               cookie, the other sessions of the account
//                               ended, and the email that tells it; 422
//                               invalid_password with another;
//   GET  /api/v1/users/me/sessions  (04-api-sessoes) the live sessions of
//                               the account, with `browser`, `os` and
//                               `current`: the one of the request first,
//                               then the others from the latest
//                               `lastActiveAt`;
//   DELETE /api/v1/users/me/sessions/:sessionId  (04-api-sessoes) ends a
//                               session of the account: 204; 400
//                               current_session for the one of the
//                               request; 404 session_not_found for one of
//                               another account, ended or unknown; 400 for
//                               an id that is not a session id;
//   DELETE /api/v1/users/me/sessions  (04-api-sessoes) ends every session
//                               of the account but the one of the request;
//   GET  /api/v1/users/me/deletion  (05-api-exclusao) the organizations the
//                               account is the only owner of, with other
//                               members, and the ones it is the only member
//                               of, from their members;
//   DELETE /api/v1/users/me     (05-api-exclusao) with the password of the
//                               account, deletes it: 204, the organizations
//                               it is the only member of gone with their
//                               tasks and invitations, it out of the
//                               others, its tasks without author, its
//                               invitations with `invitedBy: null`, its
//                               sessions ended and the cookie cleared, and
//                               the email that tells it; 422
//                               invalid_password with another, 409
//                               sole_owner while an organization blocks;
//   POST /api/v1/organizations/invitations/preview  the invitation of a
//                               token, without spending it;
//   POST /api/v1/organizations/invitations/accept   spends the invitation of
//                               a token, for the account of its email, which
//                               becomes a member, its email verified;
//   POST /api/v1/organizations      (002-criar-organizacao) creates an
//                               organization, with the account as its
//                               owner: 403 email_unverified for an account
//                               not verified, 429 after
//                               `/__organizations/limit`;
//   GET  /api/v1/organizations      a page of the organizations of the
//                               account, by `?limit=&cursor=`, in the order
//                               of their ids, as the API;
//   GET  /api/v1/organizations/:id  an organization the account is a member
//                               of: 404 for any other, 400 for an id that
//                               is not a UUID;
//                               (02-api-listas) every organization answered,
//                               here and in the other routes, has
//                               `memberCount` and `ownerCount`, counted from
//                               its members;
//   PATCH /api/v1/organizations/:id  renames it (03-renomear): 403
//                               email_unverified for an account not
//                               verified, 403 forbidden for a member;
//   DELETE /api/v1/organizations/:id  (03-api-propriedade) deletes it, as
//                               an owner, with its members, invitations and
//                               tasks: 204; 403 forbidden for another role;
//   PUT  /api/v1/organizations/:id/logo  (07-web-logo) the `image` of a
//                               `multipart/form-data` body becomes the last
//                               image received, and the organization gets a
//                               new `logoUrl` under `/__images/`: 200 with
//                               it, as the PATCH; 403 email_unverified for
//                               an account not verified; 400 without the
//                               field; 404 organization_not_found for who is
//                               not a member, 403 forbidden for a member;
//                               then what `/__uploads/next` asked for;
//   DELETE /api/v1/organizations/:id/logo  (07-web-logo) the organization
//                               has no logo: 204, also without one; the
//                               same 403 and 404;
//   POST /api/v1/organizations/:id/transfer  (03-api-propriedade) `{ userId }`
//                               becomes an owner and the caller an admin,
//                               whose invitations as admin go: 200 with
//                               role "admin"; 403 forbidden for another
//                               role, 404 member_not_found, 409
//                               already_owner for an owner, 400 for the
//                               caller's own id;
//   GET  /api/v1/organizations/:id/members  its members, a page of them, in
//                               the order of their `userId`;
//                               (02-api-listas) by `?q=&limit=&cursor=`: `q`
//                               a part of the email, whatever the case, 400
//                               over 200 characters; in the order they
//                               joined, then of their `userId`; the cursor
//                               opaque, as the API makes it
//                               (`memberCursor()`), 400 for another one;
//   DELETE /api/v1/organizations/:id/members/:userId  removes the member,
//                               as an owner (anyone) or an admin (members),
//                               and empties the assignee of the tasks of
//                               the organization they had; 409 for the
//                               last owner;
//   POST /api/v1/organizations/:id/invitations  (05-convidar) invites an
//                               email as `admin` or `member`, in place of its
//                               pending invitation: the invitation email of
//                               it; 409 for a member, 503 after
//                               `/__invitations/fail-next`;
//   GET  /api/v1/organizations/:id/invitations  (05-convidar) its pending
//                               invitations that did not expire, a page of
//                               them, in the order of their ids;
//                               (02-api-listas) each invitation, here and in
//                               the POST, has `invitedBy` as `{ id, email }`;
//   PATCH /api/v1/organizations/:id/members/:userId  (06-papeis) gives the
//                               member `{ role }`, as an owner: 409 when the
//                               only owner would stop being one;
//   DELETE /api/v1/organizations/:id/membership  (07-sair) the account
//                               leaves it, its email verified or not, and
//                               the tasks of the organization it had lose
//                               their assignee; 409 for the last owner;
//   DELETE /api/v1/organizations/:id/invitations/:invitationId
//                               (08-cancelar-convite) cancels the pending
//                               invitation, as an owner or an admin; 404
//                               invitation_not_found for any other id.
// The routes of the tasks of an organization (03-listar-tarefas) answer, in
// this order: 401 with no session, 403 email_unverified for an account not
// verified, 404 organization_not_found for who is not a member, 400 for an
// id, a body or a query out of the rules, then:
//   GET  /api/v1/organizations/:id/tasks  a page of its tasks, by
//                               `?status=&q=&sort=&limit=&cursor=`: `q` a
//                               part of the title, in any case, up to 200
//                               characters; `sort` `newest` (by default),
//                               `oldest` or `due` (the ones without a due
//                               date last), the id breaking ties; the
//                               cursor opaque, as the API makes it
//                               (`taskCursor()`), 400 for another one or
//                               one of another sort;
//   GET  /api/v1/organizations/:id/tasks/counts  (02-api) `{ all, todo,
//                               doing, done }` of the tasks `?q=` finds,
//                               whatever the status;
//   POST /api/v1/organizations/:id/tasks  creates a task, its title
//                               trimmed, `todo` by default, the account as
//                               `author`, the member of `assigneeId` as
//                               `assignee`; 409 task_title_taken; 422
//                               assignee_not_member for an `assigneeId`
//                               that is not of a member;
//   GET  /api/v1/organizations/:id/tasks/:taskId  the task; 404
//                               task_not_found, also for the one of another
//                               organization;
//   PATCH /api/v1/organizations/:id/tasks/:taskId  changes the fields of
//                               the body, `assigneeId: null` taking the
//                               assignee away; 400 for none of them, or
//                               another `null`; 404 task_not_found; 409
//                               task_title_taken; 422 assignee_not_member;
//   DELETE /api/v1/organizations/:id/tasks/:taskId  deletes it; 404
//                               task_not_found.
// The authentication has state: accounts are created, sessions open and end,
// and emails are sent. So do the invitations, the organizations and their
// tasks: Acme, of which ana is the owner, from the start, with no task, and
// the ones of the tests. As the API, a POST that a
// browser sends from another site (`Origin` or `Sec-Fetch-Site`) is a 403:
// the web must not pass those headers on.
//
// The tests drive it through the routes under `/__`:
//   POST   /__state  { "state" }      what the whole API answers:
//            ok             everything works;
//            database-down  `/ready` answers the 503 problem of the API;
//            offline        the socket closes with no response, as when the
//                           API is down.
//   POST   /__auth   { "refuseNextLogin": true }  the next login answers 429;
//   POST   /__auth/revoke             ends every session, as a password reset;
//   POST   /__auth/unverify { "email" }  the email of the account is no
//                                     longer verified;
//   POST   /__sessions { "email", "browser"?, "os"?, "lastActiveAt"? }
//                                     (04-api-sessoes) one more session of
//                                     the account, as from another browser:
//                                     201 { "id", "token" }; the sessions
//                                     of the logins have no browser nor
//                                     system;
//   GET    /__sessions                (09-web-seguranca) every session, as
//                                     `{ email, userAgent }`: the
//                                     `User-Agent` its login, or its change
//                                     of the password, came with;
//   PATCH  /__accounts { "email", "name" }  (02-api-nome) the account of
//                                     `email` gets `name`, or none with
//                                     `null`; the accounts of
//                                     `FAKE_ACCOUNTS` start without one;
//                                     (08-web-perfil) with `"role"`, `user`
//                                     or `admin`, its role in the system,
//                                     and `name` may be left out;
//                                     (05-web-avatar) with `"photoUrl"`, a
//                                     URL or `null`, its photo in every
//                                     person of it, and `name` may be left
//                                     out;
//   POST   /__invitations { "email", "organizationId"?, "role"?,
//            "expiresAt"?, "invitedBy"? }  ana invites `email`, by default
//                                     to Acme, as a member, for 7 days: the
//                                     invitation email of it; 201 { "id",
//                                     "token" }; (05-api-exclusao) with
//                                     `"invitedBy": null`, the invitation of
//                                     an account deleted since;
//   POST   /__invitations/fail-next   (05-convidar) the email of the next
//                                     invitation fails: 503, and no
//                                     invitation stays;
//   POST   /__invitations/cancel      cancels every invitation;
//   POST   /__invitations/limit       the preview answers 429, until the
//                                     next DELETE /__auth;
//   POST   /__invitations/unavailable  (04-web-convite-indisponivel) the
//                                     preview answers 503, until the DELETE
//                                     of it, which keeps the invitations, or
//                                     the next DELETE /__auth;
//   POST   /__organizations { "name", "members": [{ "email", "role",
//            "joinedAt"? }] }         an organization with those members:
//                                     201 { "id" }, the ids growing in the
//                                     order of creation;
//   PATCH  /__organizations { "name", "logoUrl" }  (05-web-avatar) the
//                                     organization of `name` gets the logo,
//                                     a URL or `null`: 204; 400 without an
//                                     organization of that name;
//   GET    /__images/<name>.webp      (05-web-avatar) the bucket: a WebP of
//                                     256×256, the same for any name, in
//                                     any state; 404 for another path under
//                                     `/__images/`;
//   POST   /__uploads/next { "status": 422 | 503 } | { "delayMs" }
//                                     (06-web-foto) the next upload, of a
//                                     photo or of a logo, answers 422
//                                     invalid_image or 503
//                                     storage_unavailable, or answers after
//                                     `delayMs`: 204; once, or until the
//                                     next DELETE /__auth;
//   GET    /__uploads/last            (06-web-foto) the bytes of the last
//                                     image received, with its
//                                     `Content-Type`; 404 without one;
//   POST   /__organizations/limit     (002-criar-organizacao) the next
//                                     creation answers 429, until it is
//                                     spent or the next DELETE /__auth;
//   POST   /__organizations/:id/members { "email", "role" }  `email` joins
//                                     the organization as `role`;
//   PATCH  /__organizations/:id/members { "email", "role" }
//                                     (09-acoes-por-papel) the member of
//                                     `email` becomes `role`, by another
//                                     page;
//   DELETE /__organizations/:id/members { "email" }  (09-acoes-por-papel)
//                                     the member of `email` is gone, by
//                                     another page, and so is the assignee
//                                     of the tasks they had there;
//   POST   /__tasks { "organizationId"?, "title", "description"?,
//            "status"?, "dueAt"?, "createdAt"?, "assignee"?, "author"? }
//                                     (03-listar-tarefas) a task, by
//                                     default of Acme, by ana, assigned to
//                                     the member of the email `assignee`
//                                     (02-api): 201 { "id" }, the ids
//                                     growing in the order of creation;
//                                     (04-tarefas-lista) by the account of
//                                     the email `author`, or, with `null`,
//                                     by an account that was deleted;
//   DELETE /__tasks/:id               (03-listar-tarefas) the task is gone,
//                                     by another page;
//   GET    /__tasks                   (03-listar-tarefas) the tasks of
//                                     every organization, each with its
//                                     `organizationId`;
//   GET    /__auth                    the sessions, the emails sent, the
//                                     memberships of every organization
//                                     and the requests received;
//   DELETE /__auth                    forgets sessions, emails,
//                                     invitations, requests, the accounts,
//                                     the organizations and the tasks
//                                     created, and the members that joined
//                                     Acme.

type Schemas = components['schemas'];
type User = Schemas['UserResponse'];
type Problem = Schemas['ProblemDetails'];
type OrganizationPage =
  operations['OrganizationsController_list_api_v1']['responses'][200]['content']['application/json'];
type MemberPage =
  operations['OrganizationsController_listMembers_api_v1']['responses'][200]['content']['application/json'];
type InvitationPage =
  operations['OrganizationsController_listInvitations_api_v1']['responses'][200]['content']['application/json'];
type TaskPage =
  operations['TasksController_list_api_v1']['responses'][200]['content']['application/json'];

export type FakeApiState = 'ok' | 'database-down' | 'offline';

const STATES: readonly string[] = ['ok', 'database-down', 'offline'];

/** A session: one login. */
export interface FakeSession {
  email: string;
  ended: boolean;
}

/**
 * (04-api-sessoes) A session as the fake keeps it: with what the list of the
 * account answers. `GET /__auth` lists it as a `FakeSession`.
 */
interface StoredSession extends FakeSession {
  /** The SHA-256 of its token, base64url, as the API names it. */
  id: string;
  browser: string | null;
  os: string | null;
  createdAt: string;
  lastActiveAt: string;
  /** (09-web-seguranca) The `User-Agent` it was opened with, if any. */
  userAgent: string | null;
}

/**
 * (09-web-seguranca) A session as `GET /__sessions` lists it: the
 * `User-Agent` its login came with, `null` without one.
 */
export interface FakeSessionAgent {
  email: string;
  userAgent: string | null;
}

/** The id of the session of `token`, as the API makes it. */
const sessionIdOf = (token: string) =>
  createHash('sha256').update(token).digest('base64url');

/** The pattern of a session id: a SHA-256 in base64url. */
const SESSION_ID = /^[A-Za-z0-9_-]{43}$/;

/** The cookie of the session, as the API names it. */
export const FAKE_API_SESSION_COOKIE = '__Host-sid';
const SESSION_COOKIE = FAKE_API_SESSION_COOKIE;
// The `Set-Cookie` that clears it: a logout, a deleted account.
const CLEARED_SESSION_COOKIE = `${SESSION_COOKIE}=; Max-Age=0; Path=/; HttpOnly; Secure; SameSite=Lax`;

/** The lifetime of a session, in seconds: the absolute one of the API. */
export const FAKE_SESSION_MAX_AGE = 7 * 24 * 60 * 60;

/** A request the API received, as the tests see it. */
export interface FakeRequest {
  method: string;
  path: string;
  headers: IncomingHttpHeaders;
}

/** An email the API sent: what Mailpit would show. */
export interface FakeEmail {
  kind:
    | 'email-verification'
    | 'password-reset'
    | 'password-changed'
    | 'invitation'
    | 'account-deleted';
  to: string;
  /**
   * The `token` of the link of the email; none in `password-changed` and
   * `account-deleted`.
   */
  token?: string;
}

type Role = Schemas['OrganizationResponse']['role'];

const isRole = (value: unknown): value is Role =>
  value === 'owner' || value === 'admin' || value === 'member';

/** A member of an organization, by the email of the account. */
export interface FakeMember {
  email: string;
  role: Role;
  joinedAt: string;
}

/** An organization, with its members. */
export interface FakeOrganization {
  id: string;
  name: string;
  /** (05-web-avatar) The URL of its logo, `null` without one. */
  logoUrl: string | null;
  createdAt: string;
  updatedAt: string;
  members: FakeMember[];
}

/** A member of an organization, as `GET /__auth` lists them. */
export interface FakeMembership {
  organizationId: string;
  email: string;
  role: Role;
}

/** What `GET /__auth` answers. */
export interface FakeAuthReport {
  sessions: FakeSession[];
  emails: FakeEmail[];
  memberships: FakeMembership[];
  requests: FakeRequest[];
}

/**
 * (05-web-avatar) The image `GET /__images/<name>.webp` answers, whatever
 * the name: a WebP of 256×256, as the API stores a photo or a logo.
 */
const SAMPLE_IMAGE = Buffer.from(
  'UklGRgoCAABXRUJQVlA4IP4BAABwFgCdASoAAQABPxGIwFosKSakICgBgCIJaW7g2nOLHCUfwgT7R4B//977Nur8lcx7mfIArGlLuoWntk9W+jhBwr3i9aUOGF2O4TYA+s+pxObdOhKFgmE+TgpY8Q5hUc/djyycx5jsyQKoPrhA13NNqJ+TrcFUUDRQr399I61Qmaj2jr/7H3sI18fT4JmEpeOjPfd3RT6XCACRdt8aDbLLD8m4NGCIY9bpvEu3e4gEJ7hg6ofKVgEhl4sLAAD8v5/kl+LP568QnKDsnn9+aMEln7hSr90e+16RKHjBofaXVjnEgU/xr2T9aBwYRZB11WgdTkXqFMBv8a9k/W2htdeDZqavB6vtTukNL+44ZzFoNfukYTRWkdaYVYhFuBSxcVZRDo3g9FyJKybT4SIpCUU6GUtOxyv/79f4RL3TvP/l3+YMacNzgue2YrmpQZ7JUvPUtU2HxzsjPiDXrbHDPJmWrvq/DqvdjKL6BamJuSFPKm63zXUUjUjxUr5OgD9IOO1do5GGPXCWRcS3cgNU5mtIZn5rb6QBLbAeLLdMvUTfnTTMr2z/RDq8GpN3QrEotznFF5untDIZp2Fgxb+2/CR0Atnxq8WYZKNtt8wFRSKxSuZgmtc/o6qGHNzL6OaP0qHTiBKpygNgNDzsQbZA4fjyqjfVk2c3np84vs7iAAA=',
  'base64',
);

/** The organization of the scenarios of the specs, of which ana is the owner. */
export const FAKE_ORGANIZATION = {
  id: '0198c0de-0000-7000-8000-000000000010',
  name: 'Acme',
} as const;

// When the accounts, the organizations and the members of the start were
// created.
const CREATED_AT = '2026-12-01T12:00:00.000Z';

const initialOrganizations = (): FakeOrganization[] => [
  {
    ...FAKE_ORGANIZATION,
    logoUrl: null,
    createdAt: CREATED_AT,
    updatedAt: CREATED_AT,
    members: [
      { email: 'ana@example.com', role: 'owner', joinedAt: CREATED_AT },
    ],
  },
];

/**
 * The id of the organization `POST /__organizations` creates the `index`th
 * time, from 0: after the one of Acme, and growing, so that the order of
 * the ids is the order of creation.
 */
const createdOrganizationId = (index: number) =>
  `0198c0de-0000-7000-8000-${(0xa1 + index).toString(16).padStart(12, '0')}`;

// As the `z.uuid()` of the API: the ids of its routes and its cursors.
const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

/** The `limit` of a list route of the API: 20 by default, up to 100. */
const pageLimit = (value: string | null): number | undefined => {
  if (value === null) return 20;
  const limit = Number(value);
  return Number.isInteger(limit) && limit >= 1 && limit <= 100
    ? limit
    : undefined;
};

/** A task, as `GET /__tasks` lists them: with its organization. */
export type FakeTask = Schemas['TaskResponse'] & { organizationId: string };

type Person = NonNullable<FakeTask['author']>;

/** The orders of `GET …/tasks`, as `?sort=`. */
type TaskSort = NonNullable<
  NonNullable<
    operations['TasksController_list_api_v1']['parameters']['query']
  >['sort']
>;

// Every order of the schema: one it gains fails to compile here.
const TASK_SORTS: Record<TaskSort, true> = {
  newest: true,
  oldest: true,
  due: true,
};

const isTaskSort = (value: unknown): value is TaskSort =>
  typeof value === 'string' && Object.hasOwn(TASK_SORTS, value);

/**
 * The `nextCursor` of a page of tasks in `sort` order that ends on `task`,
 * as the API makes it: base64url of `{ s, id }`, and `v`, the due date, in
 * `due`. For the tests that open a page after a cursor.
 */
export function taskCursor(
  sort: TaskSort,
  { id, dueAt }: Pick<FakeTask, 'id' | 'dueAt'>,
): string {
  const json = sort === 'due' ? { s: sort, id, v: dueAt } : { s: sort, id };
  return Buffer.from(JSON.stringify(json)).toString('base64url');
}

/**
 * The `nextCursor` of a page of members that ends on `member`, as the API
 * makes it: base64url of `{ v, id }`, when they joined and their `userId`.
 * For the tests that open a page after a cursor.
 */
export function memberCursor({
  joinedAt,
  userId,
}: {
  joinedAt: string;
  userId: string;
}): string {
  return Buffer.from(JSON.stringify({ v: joinedAt, id: userId })).toString(
    'base64url',
  );
}

/** Where a member is in the order of joining: when, then their `userId`. */
interface Joining {
  joinedAt: number;
  userId: string;
}

const joiningOf = (member: { joinedAt: string; userId: string }): Joining => ({
  joinedAt: Date.parse(member.joinedAt),
  userId: member.userId,
});

/** The order of the members of `GET …/members`, as the API. */
const byJoining = (a: Joining, b: Joining) =>
  a.joinedAt - b.joinedAt ||
  (a.userId < b.userId ? -1 : a.userId > b.userId ? 1 : 0);

/** Where a cursor of `memberCursor()` ends; `undefined` for another text. */
function readMemberCursor(text: string): Joining | undefined {
  try {
    const { v, id } = JSON.parse(
      Buffer.from(text, 'base64url').toString('utf8'),
    ) as Record<string, unknown>;
    if (typeof id !== 'string' || !UUID.test(id)) return;
    if (typeof v !== 'string' || Number.isNaN(Date.parse(v))) return;
    return { joinedAt: Date.parse(v), userId: id };
  } catch {
    return undefined;
  }
}

/** Where a cursor of `taskCursor()` ends; `undefined` for another text. */
function readTaskCursor(
  text: string,
): { sort: TaskSort; id: string; dueAt: string | null } | undefined {
  try {
    const { s, id, v } = JSON.parse(
      Buffer.from(text, 'base64url').toString('utf8'),
    ) as Record<string, unknown>;
    if (!isTaskSort(s) || typeof id !== 'string' || !UUID.test(id)) return;
    if (s !== 'due') return { sort: s, id, dueAt: null };
    if (v === null) return { sort: s, id, dueAt: null };
    if (typeof v !== 'string' || Number.isNaN(Date.parse(v))) return;
    return { sort: s, id, dueAt: new Date(v).toISOString() };
  } catch {
    return undefined;
  }
}

/** Compares two tasks in `sort` order: the id breaks every tie. */
function compareTasks(
  sort: TaskSort,
  a: Pick<FakeTask, 'id' | 'dueAt'>,
  b: Pick<FakeTask, 'id' | 'dueAt'>,
): number {
  const byId = a.id < b.id ? -1 : a.id > b.id ? 1 : 0;
  if (sort === 'newest') return -byId;
  if (sort === 'oldest' || a.dueAt === b.dueAt) return byId;
  // The ones without a due date last, as PostgreSQL's ascending order.
  if (a.dueAt === null) return 1;
  if (b.dueAt === null) return -1;
  return Date.parse(a.dueAt) - Date.parse(b.dueAt) || byId;
}

/** The `q` of the tasks routes: trimmed, blank as none; `false` if too long. */
const taskSearch = (value: string | null): string | undefined | false => {
  const q = value?.trim();
  if (q && q.length > 200) return false;
  return q || undefined;
};

/**
 * The id of the `index`th task, from 0: growing, as the `uuidv7()` of the
 * API, so that the order of the ids is the order of creation.
 */
const taskId = (index: number) =>
  `0198c0de-0000-7000-8000-${(0xb1 + index).toString(16).padStart(12, '0')}`;

const isTaskStatus = (value: unknown): value is FakeTask['status'] =>
  value === 'todo' || value === 'doing' || value === 'done';

// As the `z.iso.datetime({ offset: true })` of the API: with a time zone.
const ISO_DATETIME =
  /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d+)?)?(Z|[+-]\d{2}:\d{2})$/;

// The fields of a task a body may set: the ones the API reads.
const TASK_FIELDS = [
  'title',
  'description',
  'status',
  'dueAt',
  'assigneeId',
] as const;

/** What a body sets of a task, once `invalidTaskFields()` took it. */
type TaskFields = {
  [Field in Exclude<(typeof TASK_FIELDS)[number], 'assigneeId'>]?: NonNullable<
    FakeTask[Field]
  >;
} & { assigneeId?: string | null };

/**
 * The fields of the body of a task the API refuses, by the rules of
 * `apps/api/src/tasks/tasks.schemas.ts`: none may be `null`, but the
 * `assigneeId` of a change. A creation needs the title; a change
 * (`partial`), at least one field.
 */
function invalidTaskFields(
  body: Record<string, unknown>,
  partial: boolean,
): string[] {
  const { title, description, status, dueAt, assigneeId } = body;
  const invalid: string[] = [];
  if (
    !(partial && title === undefined) &&
    (typeof title !== 'string' ||
      title.trim() === '' ||
      title.trim().length > 200)
  ) {
    invalid.push('title');
  }
  if (
    description !== undefined &&
    (typeof description !== 'string' || description.length > 2000)
  ) {
    invalid.push('description');
  }
  if (status !== undefined && !isTaskStatus(status)) invalid.push('status');
  if (
    dueAt !== undefined &&
    (typeof dueAt !== 'string' ||
      !ISO_DATETIME.test(dueAt) ||
      Number.isNaN(Date.parse(dueAt)))
  ) {
    invalid.push('dueAt');
  }
  if (
    assigneeId !== undefined &&
    !(partial && assigneeId === null) &&
    (typeof assigneeId !== 'string' || !UUID.test(assigneeId))
  ) {
    invalid.push('assigneeId');
  }
  if (partial && TASK_FIELDS.every((field) => body[field] === undefined)) {
    invalid.push('');
  }
  return invalid;
}

/** The fields of a body `invalidTaskFields()` took, as the API keeps them. */
const taskFieldsOf = (body: Record<string, unknown>): TaskFields => {
  const { title, description, status, dueAt, assigneeId } = body as TaskFields;
  return {
    ...(title !== undefined && { title: title.trim() }),
    ...(assigneeId !== undefined && { assigneeId }),
    ...(description !== undefined && { description }),
    ...(status !== undefined && { status }),
    // Given back in UTC.
    ...(dueAt !== undefined && { dueAt: new Date(dueAt).toISOString() }),
  };
};

/** The task, as the API answers it: the organization is the one of the path. */
const toTaskResponse = ({
  id,
  title,
  description,
  status,
  dueAt,
  author,
  assignee,
  createdAt,
  updatedAt,
}: FakeTask): Schemas['TaskResponse'] => ({
  id,
  title,
  description,
  status,
  dueAt,
  author,
  assignee,
  createdAt,
  updatedAt,
});

/** A pending invitation, as the API keeps it, but for the hash of its token. */
type Invitation = Schemas['InvitationResponse'] & { organizationId: string };

// From one week after now: an invitation the scenarios do not date.
const INVITATION_LIFETIME_MS = 7 * 86_400_000;

/**
 * The id of the `index`th invitation, from 0: growing, as the `uuidv7()` of
 * the API, so that the order of the ids is the order of creation.
 */
const invitationId = (index: number) =>
  `0198c0de-0000-7000-9000-${(0x100 + index).toString(16).padStart(12, '0')}`;

/** Whether the invitation did not expire. */
const isPending = (invitation: Invitation) =>
  Date.parse(invitation.expiresAt) > Date.now();

/** The invitation, as the API answers it. */
const toInvitationResponse = ({
  id,
  email,
  role,
  invitedBy,
  expiresAt,
}: Invitation): Schemas['InvitationResponse'] => ({
  id,
  email,
  role,
  invitedBy,
  expiresAt,
});

/** The roles `role` may invite as, as the `invite` ability of the API. */
const invitableRoles = (role: Role): Invitation['role'][] =>
  role === 'owner' ? ['admin', 'member'] : role === 'admin' ? ['member'] : [];

/** The accounts that exist from the start: the ones of the scenarios of the specs. */
export const FAKE_ACCOUNTS = {
  'ana@example.com': 'senha-da-ana-123',
  'bia@example.com': 'senha-da-bia-123',
} as const satisfies Record<string, string>;

// The limit of `POST /auth/email/verification`. In the API, each 10 minutes.
const VERIFICATION_EMAILS_LIMIT = 3;

// The limit of `POST /auth/password/forgot`, by IP. In the API, each 10 minutes.
const RESET_REQUESTS_LIMIT = 5;

const LIVE = { status: 'ok', info: {}, error: {}, details: {} };
const DATABASE = { database: { status: 'up', responseTime: 3 } };
const READY = { status: 'ok', info: DATABASE, error: {}, details: DATABASE };

interface Account {
  password: string;
  user: User;
  /** The verification emails it asked for, after the one of the sign-up. */
  resent: number;
}

const account = (
  email: string,
  password: string,
  index: number,
  emailVerified: boolean,
  name: string | null = null,
): Account => ({
  password,
  user: {
    id: `0198c0de-0000-7000-8000-${String(index + 1).padStart(12, '0')}`,
    email,
    name,
    photoUrl: null,
    emailVerified,
    role: 'user',
    createdAt: CREATED_AT,
    updatedAt: CREATED_AT,
  },
  resent: 0,
});

const initialAccounts = () =>
  new Map(
    Object.entries(FAKE_ACCOUNTS).map(([email, password], index) => [
      email,
      account(email, password, index, true),
    ]),
  );

/** Whether the API takes `password` as a new one. */
const isNewPassword = (password: unknown): password is string =>
  typeof password === 'string' &&
  password.length >= 12 &&
  password.length <= 128;

/** Whether the API takes `name` as the name of an organization: 1 to 100, trimmed. */
const isOrganizationName = (name: unknown): name is string =>
  typeof name === 'string' && name.trim() !== '' && name.trim().length <= 100;

/** Whether the API takes `name` as the name of an account: the rules of an organization's. */
const isAccountName = isOrganizationName;

/**
 * The fields of a sign-up the API refuses, by the rules of
 * `apps/api/src/auth/auth.schemas.ts`.
 */
function invalidSignUpFields(body: Record<string, unknown>): string[] {
  const { name, email, password, organizationName, invitationToken } = body;
  const invalid: string[] = [];
  if (!isAccountName(name)) invalid.push('name');
  if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    invalid.push('email');
  }
  if (!isNewPassword(password)) invalid.push('password');
  // One form or the other, as the API: an invitation token in place of
  // the organization.
  if (invitationToken !== undefined) {
    if (typeof invitationToken !== 'string' || invitationToken === '') {
      invalid.push('invitationToken');
    }
    if (organizationName !== undefined) {
      invalid.push('invitationToken', 'organizationName');
    }
  } else if (
    organizationName !== undefined &&
    !isOrganizationName(organizationName)
  ) {
    invalid.push('organizationName');
  }
  return invalid;
}

/** (06-web-foto) The statuses `/__uploads/next` may refuse an upload with. */
type UploadRefusal = 422 | 503;

/** (06-web-foto) The code and the detail of each, as the API. */
const UPLOAD_REFUSALS: Record<UploadRefusal, [string, string]> = {
  422: [
    'invalid_image',
    'The image must be a JPEG, PNG or WebP file of up to 2 MB',
  ],
  503: [
    'storage_unavailable',
    'The file storage is unavailable; try again later',
  ],
};

/** (06-web-foto) What `/__uploads/next` asks of the next upload. */
type NextUpload = { status: UploadRefusal } | { delayMs: number };

/** (06-web-foto) An image an upload received, as it came. */
interface ReceivedImage {
  bytes: Buffer;
  type: string;
}

/**
 * (06-web-foto) The file of the field `image` of a `multipart/form-data`
 * body, or `undefined` without one.
 */
async function readImage(
  req: IncomingMessage,
): Promise<ReceivedImage | undefined> {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(chunk as Buffer);
  const form = await new Response(Buffer.concat(chunks), {
    headers: { 'Content-Type': req.headers['content-type'] ?? '' },
  })
    .formData()
    .catch(() => undefined);
  const image = form?.get('image');
  if (!(image instanceof Blob)) return undefined;
  return { bytes: Buffer.from(await image.arrayBuffer()), type: image.type };
}

/** (06-web-foto) Where the bucket of the fake is, as the request reached it. */
const imagesUrl = (req: IncomingMessage) =>
  `http://${req.headers.host ?? '127.0.0.1'}/__images`;

async function readJson(
  req: IncomingMessage,
): Promise<Record<string, unknown>> {
  let body = '';
  for await (const chunk of req) body += String(chunk);
  const parsed: unknown = body === '' ? {} : JSON.parse(body);
  return typeof parsed === 'object' && parsed !== null
    ? (parsed as Record<string, unknown>)
    : {};
}

export interface FakeApi {
  url: string;
  setState(state: FakeApiState): void;
  close(): Promise<void>;
}

/** Starts the fake API; port 0 picks a free one. */
export async function startFakeApi(
  port = 0,
  host = '127.0.0.1',
): Promise<FakeApi> {
  let state: FakeApiState = 'ok';
  let refuseNextLogin = false;
  let accounts = initialAccounts();
  let emails: FakeEmail[] = [];
  let requests: FakeRequest[] = [];
  let organizations = initialOrganizations();
  // By the email of a member with no account: the `userId` of it.
  const memberIds = new Map<string, string>();
  /** The `userId` of the member of `email`: the id of its account, if any. */
  const userIdOf = (email: string): string => {
    const id = accounts.get(email)?.user.id ?? memberIds.get(email);
    if (id) return id;
    const generated = randomUUID();
    memberIds.set(email, generated);
    return generated;
  };
  /** The name of the account of `email`: `null` without one, or no account. */
  const nameOf = (email: string): string | null =>
    accounts.get(email)?.user.name ?? null;
  /** (05-web-avatar) The photo of the account of `email`: `null` without one, or no account. */
  const photoOf = (email: string): string | null =>
    accounts.get(email)?.user.photoUrl ?? null;
  /** The account of `email` as a person: an author, an assignee, who invited. */
  const personOf = (email: string): Person => ({
    id: userIdOf(email),
    email,
    name: nameOf(email),
    photoUrl: photoOf(email),
  });
  let tasks: FakeTask[] = [];
  // The tasks created since the last reset: the ids keep growing when one
  // is deleted.
  let tasksCreated = 0;
  /** Creates a task of the organization, by `author`, at `at`. */
  const addTask = (
    organizationId: string,
    { title = '', description, status = 'todo', dueAt }: TaskFields,
    assignee: Person | null,
    author: Person | null,
    at: string,
  ): FakeTask => {
    const created: FakeTask = {
      id: taskId(tasksCreated++),
      organizationId,
      title,
      description: description ?? null,
      status,
      dueAt: dueAt ?? null,
      author,
      assignee,
      createdAt: at,
      updatedAt: at,
    };
    tasks.push(created);
    return created;
  };
  /** The member of the organization `is` picks, as a person. */
  const memberAsPerson = (
    organizationId: string,
    is: (member: { id: string; email: string }) => boolean,
  ): Person | undefined =>
    organizationById(organizationId)
      ?.members.map(({ email }) => personOf(email))
      .find(is);
  /**
   * The member of `email` leaves the organization: the tasks of it they
   * had lose their assignee, as the foreign key of the API does.
   */
  const unassign = (organizationId: string, email: string) => {
    for (const each of tasks) {
      if (
        each.organizationId === organizationId &&
        each.assignee?.email === email
      ) {
        each.assignee = null;
      }
    }
  };
  // The preview answers the 429 of its limit, until the next reset.
  let limitPreviews = false;
  // The preview answers 503, until its DELETE or the next reset.
  let unavailablePreviews = false;
  // The next creation of an organization answers 429, until the next reset.
  let limitNextCreation = false;
  // (06-web-foto) What the next upload answers, once, until the next reset.
  let nextUpload: NextUpload | null = null;
  // (06-web-foto) The last image an upload received, until the next reset.
  let lastUpload: ReceivedImage | null = null;
  let resetRequests = 0;
  // By the token of an invitation still pending: who it is for.
  const invitations = new Map<string, Invitation>();
  // The invitations created so far: the ids keep growing across resets.
  let invitationsCreated = 0;
  // The email of the next invitation fails, until the next reset.
  let failNextInvitation = false;
  /** Deletes the invitations `matches` picks. */
  const dropInvitationsWhere = (
    matches: (invitation: Invitation) => boolean,
  ) => {
    for (const [token, invitation] of invitations) {
      if (matches(invitation)) invitations.delete(token);
    }
  };
  /** Deletes the pending invitation of `email` to the organization, if any. */
  const dropInvitation = (organizationId: string, email: string) =>
    dropInvitationsWhere(
      (invitation) =>
        invitation.organizationId === organizationId &&
        invitation.email === email,
    );
  /**
   * (02-api-nome) Gives the account of `email` the name, or none with
   * `null`, and so every person of it the routes answer: as the API, which
   * reads the name of the account each time. (05-web-avatar) The same for
   * its `photoUrl`.
   */
  const updatePerson = (
    email: string,
    fields: Partial<Pick<Person, 'name' | 'photoUrl'>>,
  ) => {
    const changed = accounts.get(email)!;
    changed.user = { ...changed.user, ...fields };
    for (const each of tasks) {
      for (const person of [each.author, each.assignee]) {
        if (person?.email === email) Object.assign(person, fields);
      }
    }
    for (const invitation of invitations.values()) {
      if (invitation.invitedBy?.email === email) {
        invitation.invitedBy = { ...invitation.invitedBy, ...fields };
      }
    }
  };
  /**
   * Invites `email` to the organization of `organizationId` as `role`, in
   * place of its pending invitation there, as the API: a new id and token,
   * and the invitation email. Gives back the invitation and the token.
   */
  const storeInvitation = (
    fields: Omit<Invitation, 'id'>,
  ): { invitation: Invitation; token: string } => {
    dropInvitation(fields.organizationId, fields.email);
    const invitation = { id: invitationId(invitationsCreated++), ...fields };
    const token = randomUUID();
    invitations.set(token, invitation);
    emails.push({ kind: 'invitation', to: fields.email, token });
    return { invitation, token };
  };
  /** `organization` as the API answers it to `email`, when a member. */
  const asSeenBy = (
    organization: FakeOrganization | undefined,
    email: string,
  ): Schemas['OrganizationResponse'] | undefined => {
    if (!organization) return undefined;
    const { members, ...seen } = organization;
    const member = members.find((each) => each.email === email);
    return (
      member && {
        ...seen,
        role: member.role,
        memberCount: members.length,
        ownerCount: members.filter((each) => each.role === 'owner').length,
      }
    );
  };
  /**
   * Creates an organization of `name` with `members`, at `at`: its id after
   * the ones before, so that the order of the ids is the order of creation.
   */
  const addOrganization = (
    name: string,
    members: FakeMember[],
    at: string,
  ): FakeOrganization => {
    const created = {
      id: createdOrganizationId(organizations.length - 1),
      name,
      logoUrl: null,
      createdAt: at,
      updatedAt: at,
      members,
    };
    organizations.push(created);
    return created;
  };
  /** The organization of `id`, if it exists. */
  const organizationById = (id: string) =>
    organizations.find((one) => one.id === id);
  /** The organization of an invitation, with the role of `email` in it. */
  const organizationOf = (invitation: Invitation, email: string) =>
    asSeenBy(organizationById(invitation.organizationId), email);
  /** `email` joins the organization of the invitation, as its role. */
  const join = ({ organizationId, role }: Invitation, email: string) =>
    organizationById(organizationId)?.members.push({
      email,
      role,
      joinedAt: new Date().toISOString(),
    });
  /** The pending invitation of `token`, if any and not expired. */
  const findInvitation = (token: unknown) => {
    const invitation =
      typeof token === 'string' ? invitations.get(token) : undefined;
    return invitation && isPending(invitation) ? invitation : undefined;
  };
  // By the token of a verification email that still works: whose it is.
  const verificationTokens = new Map<string, string>();
  /** Sends a verification email to `to`: the ones before stop working. */
  const sendVerificationEmail = (to: string) => {
    for (const [token, email] of verificationTokens) {
      if (email === to) verificationTokens.delete(token);
    }
    const token = randomUUID();
    verificationTokens.set(token, to);
    emails.push({ kind: 'email-verification', to, token });
  };
  // By the token of a reset email that still works: whose it is.
  const resetTokens = new Map<string, string>();
  // By the token of its cookie: whose it is, and whether it ended.
  const sessions = new Map<string, StoredSession>();
  /** Opens a session of `email`, and gives back the token of its cookie. */
  const openSession = (
    email: string,
    {
      browser = null,
      os = null,
      lastActiveAt,
      userAgent = null,
    }: Partial<
      Pick<StoredSession, 'browser' | 'os' | 'lastActiveAt' | 'userAgent'>
    > = {},
  ): string => {
    const token = randomBytes(32).toString('base64url');
    const now = new Date().toISOString();
    sessions.set(token, {
      email,
      ended: false,
      id: sessionIdOf(token),
      browser,
      os,
      createdAt: now,
      lastActiveAt: lastActiveAt ?? now,
      userAgent,
    });
    return token;
  };
  /** A session as `GET /__auth` lists it. */
  const reported = ({ email, ended }: StoredSession): FakeSession => ({
    email,
    ended,
  });
  /**
   * (05-api-exclusao) What deleting the account of `email` would do to its
   * organizations, from their members, as the API answers it.
   */
  const deletionOf = (
    email: string,
  ): Schemas['AccountDeletionPreviewResponse'] => {
    const own = organizations.flatMap((each) => asSeenBy(each, email) ?? []);
    const named = ({ id, name }: (typeof own)[number]) => ({ id, name });
    return {
      // As the API: the only owner, with other members.
      blockingOrganizations: own
        .filter(
          ({ role, ownerCount, memberCount }) =>
            role === 'owner' && ownerCount === 1 && memberCount > 1,
        )
        .map(named),
      organizationsToDelete: own
        .filter(({ memberCount }) => memberCount === 1)
        .map(named),
    };
  };
  /** Ends every session of the account of `email`. */
  const endSessionsOf = (email: string) => {
    for (const session of sessions.values()) {
      if (session.email === email) session.ended = true;
    }
  };

  const server: Server = createServer(async (req, res) => {
    const method = req.method ?? 'GET';
    const [path, search] = (req.url ?? '/').split('?');
    const query = new URLSearchParams(search);
    const json = (status: number, body: unknown, type = 'application/json') => {
      res.writeHead(status, { 'Content-Type': type });
      res.end(JSON.stringify(body));
    };
    const problem = (
      status: number,
      code: string,
      detail: string,
      errors?: Problem['errors'],
    ) => {
      const body: Problem = {
        type: `/problems/${code}`,
        title: code,
        status,
        detail,
        instance: path,
        requestId: randomUUID(),
        errors,
      };
      json(status, body, 'application/problem+json');
    };
    /** The 400 of the API, with an error on each of `fields`. */
    const invalid = (...fields: string[]) =>
      problem(
        400,
        'validation_error',
        'The request is invalid.',
        fields.map((field) => ({ path: field, message: 'Invalid input' })),
      );
    // As the API: a missing, unknown or ended session is no credentials.
    const unauthorized = () =>
      problem(401, 'missing_credentials', 'Authentication is required.');
    const tooManyRequests = () =>
      problem(429, 'too_many_requests', 'Too many requests.');
    /**
     * (06-web-foto) Spends what `/__uploads/next` asked for: waits its
     * delay, and gives back the status of the refusal, if any.
     */
    const takeNextUpload = async (): Promise<UploadRefusal | undefined> => {
      const next = nextUpload;
      nextUpload = null;
      if (next && 'delayMs' in next) {
        await new Promise((resolve) => setTimeout(resolve, next.delayMs));
        return undefined;
      }
      return next?.status;
    };
    /** The 422 of a token of an invitation that is not pending. */
    const invalidInvitationToken = () =>
      problem(
        422,
        'invalid_invitation_token',
        'The invitation token is invalid or has expired.',
      );
    /** The 403 of an invitation for another email than the account's. */
    const invitationEmailMismatch = () =>
      problem(
        403,
        'invitation_email_mismatch',
        'The invitation is for another email address.',
      );
    /**
     * Spends the pending invitation of `token`, when it is for `email`, and
     * gives it back. Otherwise answers why, as the API: `undefined`.
     */
    const consumeInvitation = (
      token: unknown,
      email: string,
    ): Invitation | undefined => {
      const invitation = findInvitation(token);
      if (!invitation) return void invalidInvitationToken();
      if (invitation.email !== email) return void invitationEmailMismatch();
      invitations.delete(token as string);
      return invitation;
    };
    /** The token of the session cookie of the request, if any. */
    const sessionToken = (): string | undefined =>
      req.headers.cookie
        ?.split(';')
        .map((pair) => pair.trim().split('='))
        .find(([name]) => name === SESSION_COOKIE)?.[1];
    /** The session of the request, if it goes on, marked active. */
    const currentSession = (): StoredSession | undefined => {
      const token = sessionToken();
      const session = token ? sessions.get(token) : undefined;
      if (!session || session.ended) return undefined;
      session.lastActiveAt = new Date().toISOString();
      return session;
    };
    /** The account of the session of the request, if it goes on. */
    const authenticate = (): Account | undefined => {
      const session = currentSession();
      return session && accounts.get(session.email);
    };
    /** (04-api-sessoes) The sessions of the account of `email` that go on. */
    const liveSessionsOf = (email: string): StoredSession[] =>
      [...sessions.values()].filter(
        (session) => session.email === email && !session.ended,
      );

    // ── The routes the tests drive it through ─────────────────────────────
    // 05-web-avatar: the bucket, whatever the state of the API.
    if (path.startsWith('/__images/') && method === 'GET') {
      if (!/^\/__images\/[^/]+\.webp$/.test(path)) {
        res.writeHead(404);
        return void res.end();
      }
      res.writeHead(200, { 'Content-Type': 'image/webp' });
      return void res.end(SAMPLE_IMAGE);
    }
    if (path === '/__state' && method === 'POST') {
      const next = (await readJson(req)).state;
      if (typeof next !== 'string' || !STATES.includes(next)) {
        return json(400, { error: `Unknown state: ${String(next)}` });
      }
      state = next as FakeApiState;
      return json(200, { state });
    }
    if (path === '/__auth/revoke' && method === 'POST') {
      for (const session of sessions.values()) session.ended = true;
      return json(200, { sessions: [...sessions.values()].map(reported) });
    }
    if (path === '/__auth/unverify' && method === 'POST') {
      const { email } = await readJson(req);
      const unverified =
        typeof email === 'string' ? accounts.get(email) : undefined;
      if (!unverified) return json(400, { error: `No account: ${email}` });
      unverified.user = { ...unverified.user, emailVerified: false };
      return json(200, unverified.user);
    }
    // 04-api-sessoes
    if (path === '/__sessions' && method === 'POST') {
      const { email, browser, os, lastActiveAt } = await readJson(req);
      if (typeof email !== 'string' || !accounts.has(email)) {
        return json(400, { error: `No account: ${String(email)}` });
      }
      const token = openSession(email, {
        browser: (browser as string | undefined) ?? null,
        os: (os as string | undefined) ?? null,
        lastActiveAt: lastActiveAt as string | undefined,
      });
      return json(201, { id: sessionIdOf(token), token });
    }
    // 09-web-seguranca
    if (path === '/__sessions' && method === 'GET') {
      const agents: FakeSessionAgent[] = [...sessions.values()].map(
        ({ email, userAgent }) => ({ email, userAgent }),
      );
      return json(200, agents);
    }
    // 02-api-nome
    if (path === '/__accounts' && method === 'PATCH') {
      // (08-web-perfil) `role`; (05-web-avatar) `photoUrl`; `name` may be
      // left out when one of them comes.
      const { email, name, role, photoUrl } = await readJson(req);
      if (typeof email !== 'string' || !accounts.has(email)) {
        return json(400, { error: `No account: ${String(email)}` });
      }
      if (role !== undefined && role !== 'user' && role !== 'admin') {
        return json(400, { error: 'The role of the system: user or admin.' });
      }
      if (
        photoUrl !== undefined &&
        photoUrl !== null &&
        typeof photoUrl !== 'string'
      ) {
        return json(400, { error: 'A URL for the photo, or null.' });
      }
      const nameRequired = role === undefined && photoUrl === undefined;
      if (
        (name !== undefined || nameRequired) &&
        name !== null &&
        typeof name !== 'string'
      ) {
        return json(400, { error: 'Name the account, or send null.' });
      }
      updatePerson(email, {
        ...(name !== undefined && { name }),
        ...(photoUrl !== undefined && { photoUrl }),
      });
      if (role !== undefined) accounts.get(email)!.user.role = role;
      return json(200, accounts.get(email)!.user);
    }
    if (path === '/__invitations' && method === 'POST') {
      const {
        email,
        organizationId = FAKE_ORGANIZATION.id,
        role = 'member',
        expiresAt = new Date(Date.now() + INVITATION_LIFETIME_MS).toISOString(),
        invitedBy,
      } = await readJson(req);
      if (typeof email !== 'string') {
        return json(400, { error: 'Invite with an email.' });
      }
      // As the API: inviting again replaces the invitation.
      const { invitation, token } = storeInvitation({
        organizationId: organizationId as string,
        email,
        role: role as Invitation['role'],
        invitedBy: invitedBy === null ? null : personOf('ana@example.com'),
        expiresAt: expiresAt as string,
      });
      return json(201, { id: invitation.id, token });
    }
    if (path === '/__invitations/fail-next' && method === 'POST') {
      failNextInvitation = true;
      return json(200, {});
    }
    if (path === '/__invitations/limit' && method === 'POST') {
      limitPreviews = true;
      return json(200, {});
    }
    if (path === '/__invitations/unavailable' && method === 'POST') {
      unavailablePreviews = true;
      return json(200, {});
    }
    if (path === '/__invitations/unavailable' && method === 'DELETE') {
      unavailablePreviews = false;
      return json(200, {});
    }
    if (path === '/__invitations/cancel' && method === 'POST') {
      invitations.clear();
      return json(200, {});
    }
    // 06-web-foto
    if (path === '/__uploads/next' && method === 'POST') {
      const { status, delayMs } = await readJson(req);
      if (status === 422 || status === 503) nextUpload = { status };
      else if (typeof delayMs === 'number') nextUpload = { delayMs };
      else
        return json(400, { error: 'Give a status, 422 or 503, or a delayMs.' });
      res.writeHead(204);
      return void res.end();
    }
    if (path === '/__uploads/last' && method === 'GET') {
      if (!lastUpload) return json(404, { error: 'No image received.' });
      res.writeHead(200, { 'Content-Type': lastUpload.type });
      return void res.end(lastUpload.bytes);
    }
    if (path === '/__organizations/limit' && method === 'POST') {
      limitNextCreation = true;
      return json(200, {});
    }
    // 05-web-avatar
    if (path === '/__organizations' && method === 'PATCH') {
      const { name, logoUrl } = await readJson(req);
      const changed = organizations.find((each) => each.name === name);
      if (!changed || (logoUrl !== null && typeof logoUrl !== 'string')) {
        return json(400, {
          error: 'Give the logo, or null, of an organization by name.',
        });
      }
      changed.logoUrl = logoUrl;
      res.writeHead(204);
      return void res.end();
    }
    if (path === '/__organizations' && method === 'POST') {
      const { name, members } = await readJson(req);
      if (typeof name !== 'string' || !Array.isArray(members)) {
        return json(400, { error: 'Create with a name and the members.' });
      }
      const { id } = addOrganization(
        name,
        (members as Partial<FakeMember>[]).map(
          ({ email, role, joinedAt = CREATED_AT }) => ({
            email: email!,
            role: role!,
            joinedAt,
          }),
        ),
        CREATED_AT,
      );
      return json(201, { id });
    }
    // 04-remover
    const joining = /^\/__organizations\/([^/]+)\/members$/.exec(path);
    if (joining && method === 'POST') {
      const { email, role } = await readJson(req);
      const joined = organizations.find(({ id }) => id === joining[1]);
      if (!joined || typeof email !== 'string' || !isRole(role)) {
        return json(400, {
          error: 'Join an organization with an email and a role.',
        });
      }
      joined.members.push({ email, role, joinedAt: CREATED_AT });
      return json(201, {});
    }
    // 09-acoes-por-papel: what changes between opening a page and sending
    // its action.
    if (joining && (method === 'PATCH' || method === 'DELETE')) {
      const { email, role } = await readJson(req);
      const changed = organizations.find(({ id }) => id === joining[1]);
      const found = changed?.members.find((each) => each.email === email);
      if (!changed || !found || (method === 'PATCH' && !isRole(role))) {
        return json(400, {
          error: 'Change a member of an organization by email, to a role.',
        });
      }
      if (method === 'PATCH') found.role = role as Role;
      else {
        changed.members = changed.members.filter((each) => each !== found);
        unassign(changed.id, found.email);
      }
      return json(200, {});
    }
    // 03-listar-tarefas
    if (path === '/__tasks' && method === 'POST') {
      const {
        organizationId = FAKE_ORGANIZATION.id,
        createdAt = CREATED_AT,
        assignee,
        author = 'ana@example.com',
        ...fields
      } = await readJson(req);
      const assigned =
        assignee === undefined
          ? null
          : memberAsPerson(
              organizationId as string,
              ({ email }) => email === assignee,
            );
      if (
        invalidTaskFields(fields, false).length > 0 ||
        !organizationById(organizationId as string) ||
        assigned === undefined
      ) {
        return json(400, {
          error:
            'Create a task with a title, in an organization that exists, assigned to a member of it.',
        });
      }
      const { id } = addTask(
        organizationId as string,
        taskFieldsOf(fields),
        assigned,
        author === null ? null : personOf(author as string),
        createdAt as string,
      );
      return json(201, { id });
    }
    if (path === '/__tasks' && method === 'GET') return json(200, tasks);
    const deletedTask = /^\/__tasks\/([^/]+)$/.exec(path);
    if (deletedTask && method === 'DELETE') {
      if (!tasks.some(({ id }) => id === deletedTask[1])) {
        return json(400, { error: `No task: ${deletedTask[1]}` });
      }
      tasks = tasks.filter(({ id }) => id !== deletedTask[1]);
      return json(200, {});
    }
    if (path === '/__auth') {
      if (method === 'POST') {
        const body = await readJson(req);
        if (body.refuseNextLogin === true) refuseNextLogin = true;
        else return json(400, { error: `Unknown: ${JSON.stringify(body)}` });
        return json(200, { refuseNextLogin });
      }
      if (method === 'DELETE') {
        refuseNextLogin = false;
        accounts = initialAccounts();
        emails = [];
        requests = [];
        organizations = initialOrganizations();
        tasks = [];
        tasksCreated = 0;
        memberIds.clear();
        limitPreviews = false;
        unavailablePreviews = false;
        limitNextCreation = false;
        nextUpload = null;
        lastUpload = null;
        invitations.clear();
        failNextInvitation = false;
        resetRequests = 0;
        sessions.clear();
        verificationTokens.clear();
        resetTokens.clear();
      }
      const report: FakeAuthReport = {
        sessions: [...sessions.values()].map(reported),
        emails,
        memberships: organizations.flatMap(({ id, members }) =>
          members.map(({ email, role }) => ({
            organizationId: id,
            email,
            role,
          })),
        ),
        requests,
      };
      return json(200, report);
    }

    // ── The API ───────────────────────────────────────────────────────────
    if (state === 'offline') return void req.socket.destroy();
    requests.push({ method, path, headers: req.headers });

    // As `app.enableCsrfProtection()`: the server of the web sends neither.
    const fromBrowser =
      req.headers.origin !== undefined ||
      req.headers['sec-fetch-site'] !== undefined;
    if (method !== 'GET' && method !== 'HEAD' && fromBrowser) {
      return problem(403, 'forbidden', 'Cross-origin request refused.');
    }

    if (path === '/health') return json(200, LIVE);
    if (path === '/ready') {
      return state === 'ok'
        ? json(200, READY)
        : problem(503, 'service_unavailable', 'The service is not ready.');
    }

    if (path === '/api/v1/auth/register' && method === 'POST') {
      const body = await readJson(req);
      const refused = invalidSignUpFields(body);
      if (refused.length > 0) return invalid(...refused);
      const email = (body.email as string).toLowerCase();
      const { invitationToken } = body;
      // From an invitation: spent as by its acceptance, before the account.
      let invitation: Invitation | undefined;
      if (invitationToken !== undefined) {
        invitation = consumeInvitation(invitationToken, email);
        if (!invitation) return;
      }
      if (accounts.has(email)) {
        // As the transaction of the API, undone: the invitation stays.
        if (invitation) invitations.set(invitationToken as string, invitation);
        return problem(
          409,
          'email_already_registered',
          'An account with this email already exists.',
        );
      }
      // The invitation proves the email: no link to verify it.
      const created = account(
        email,
        body.password as string,
        accounts.size,
        invitation !== undefined,
        (body.name as string).trim(),
      );
      accounts.set(email, created);
      if (invitation) {
        join(invitation, email);
      } else {
        // (06-web-cadastro) As the API, the account owns the organization
        // of the name sent, or "Minha organização".
        const now = new Date().toISOString();
        addOrganization(
          (body.organizationName as string | undefined)?.trim() ??
            'Minha organização',
          [{ email, role: 'owner', joinedAt: now }],
          now,
        );
        sendVerificationEmail(email);
      }
      return json(201, created.user);
    }

    if (path === '/api/v1/auth/login' && method === 'POST') {
      const { email, password } = await readJson(req);
      if (refuseNextLogin) {
        refuseNextLogin = false;
        return tooManyRequests();
      }
      if (
        typeof email !== 'string' ||
        typeof password !== 'string' ||
        accounts.get(email)?.password !== password
      ) {
        return problem(401, 'invalid_credentials', 'Invalid credentials.');
      }
      // As the API, against session fixation: the session of the request ends.
      const replaced = sessions.get(sessionToken() ?? '');
      if (replaced) replaced.ended = true;
      // (09-web-seguranca) As the API, which keeps it with the session.
      const token = openSession(email, {
        userAgent: req.headers['user-agent'] ?? null,
      });
      res.setHeader(
        'Set-Cookie',
        `${SESSION_COOKIE}=${token}; Max-Age=${FAKE_SESSION_MAX_AGE}; Path=/; HttpOnly; Secure; SameSite=Lax`,
      );
      return json(200, accounts.get(email)!.user);
    }

    if (path === '/api/v1/auth/logout' && method === 'POST') {
      if (!authenticate()) return unauthorized();
      sessions.get(sessionToken()!)!.ended = true;
      res.writeHead(204, {
        'Set-Cookie': CLEARED_SESSION_COOKIE,
      });
      return void res.end();
    }

    if (path === '/api/v1/auth/email/verify' && method === 'POST') {
      const { token } = await readJson(req);
      const email =
        typeof token === 'string' ? verificationTokens.get(token) : undefined;
      const verified = email ? accounts.get(email) : undefined;
      if (!verified) {
        return problem(
          422,
          'invalid_email_verification_token',
          'The email verification token is invalid or has expired.',
        );
      }
      verificationTokens.delete(token as string);
      verified.user = { ...verified.user, emailVerified: true };
      const body: Schemas['EmailVerifiedResponse'] = { emailVerified: true };
      return json(200, body);
    }

    if (path === '/api/v1/auth/email/verification' && method === 'POST') {
      const asking = authenticate();
      if (!asking) return unauthorized();
      if (asking.resent >= VERIFICATION_EMAILS_LIMIT) return tooManyRequests();
      asking.resent += 1;
      if (!asking.user.emailVerified) sendVerificationEmail(asking.user.email);
      res.writeHead(202);
      return void res.end();
    }

    if (path === '/api/v1/auth/password/forgot' && method === 'POST') {
      const { email } = await readJson(req);
      if (typeof email !== 'string' || email === '') {
        return invalid('email');
      }
      if (resetRequests >= RESET_REQUESTS_LIMIT) return tooManyRequests();
      resetRequests += 1;
      const to = email.trim().toLowerCase();
      // The same answer whether or not the address has an account.
      if (accounts.has(to)) {
        const token = randomUUID();
        resetTokens.set(token, to);
        emails.push({ kind: 'password-reset', to, token });
      }
      res.writeHead(202);
      return void res.end();
    }

    if (path === '/api/v1/auth/password/reset' && method === 'POST') {
      const { token, password } = await readJson(req);
      if (typeof token !== 'string' || token === '') {
        return invalid('token');
      }
      // As the API: the password is checked before the token is spent.
      if (!isNewPassword(password)) {
        return invalid('password');
      }
      const email = resetTokens.get(token);
      const owner = email ? accounts.get(email) : undefined;
      if (!email || !owner) {
        return problem(
          422,
          'invalid_password_reset_token',
          'The password reset token is invalid or has expired.',
        );
      }
      for (const [other, to] of resetTokens) {
        if (to === email) resetTokens.delete(other);
      }
      owner.password = password as string;
      // The link reached the address.
      owner.user = { ...owner.user, emailVerified: true };
      endSessionsOf(email);
      emails.push({ kind: 'password-changed', to: email });
      const body: Schemas['PasswordResetResponse'] = { passwordReset: true };
      return json(200, body);
    }

    if (path === '/api/v1/users/me' && method === 'GET') {
      const current = authenticate();
      return current ? json(200, current.user) : unauthorized();
    }

    // (03-api-senha)
    if (path === '/api/v1/users/me/password' && method === 'POST') {
      const current = authenticate();
      if (!current) return unauthorized();
      const { currentPassword, newPassword } = await readJson(req);
      if (typeof currentPassword !== 'string') {
        return invalid('currentPassword');
      }
      if (!isNewPassword(newPassword)) return invalid('newPassword');
      if (currentPassword !== current.password) {
        return problem(422, 'invalid_password', 'The password is incorrect.');
      }
      current.password = newPassword;
      const { email } = current.user;
      // As the API: the session of the request goes on under a new token,
      // and every other session of the account ends.
      endSessionsOf(email);
      // (09-web-seguranca) The new token keeps the `User-Agent` it came with.
      const token = openSession(email, {
        userAgent: req.headers['user-agent'] ?? null,
      });
      emails.push({ kind: 'password-changed', to: email });
      res.writeHead(204, {
        'Set-Cookie': `${SESSION_COOKIE}=${token}; Max-Age=${FAKE_SESSION_MAX_AGE}; Path=/; HttpOnly; Secure; SameSite=Lax`,
      });
      return void res.end();
    }

    // (05-api-exclusao). No verified email needed.
    if (path === '/api/v1/users/me/deletion' && method === 'GET') {
      const current = authenticate();
      if (!current) return unauthorized();
      return json(200, deletionOf(current.user.email));
    }
    if (path === '/api/v1/users/me' && method === 'DELETE') {
      const current = authenticate();
      if (!current) return unauthorized();
      const { password } = await readJson(req);
      if (typeof password !== 'string') return invalid('password');
      if (password !== current.password) {
        return problem(422, 'invalid_password', 'The password is incorrect.');
      }
      const { email } = current.user;
      const preview = deletionOf(email);
      if (preview.blockingOrganizations.length > 0) {
        return problem(
          409,
          'sole_owner',
          'The account is the only owner of organizations with other members.',
        );
      }
      const deleted = new Set(
        preview.organizationsToDelete.map(({ id }) => id),
      );
      organizations = organizations.filter((each) => !deleted.has(each.id));
      tasks = tasks.filter((each) => !deleted.has(each.organizationId));
      dropInvitationsWhere((each) => deleted.has(each.organizationId));
      for (const each of organizations) {
        each.members = each.members.filter((member) => member.email !== email);
        unassign(each.id, email);
      }
      // As the API: the tasks and the invitations of the account stay.
      for (const each of tasks) {
        if (each.author?.email === email) each.author = null;
      }
      for (const each of invitations.values()) {
        if (each.invitedBy?.email === email) each.invitedBy = null;
      }
      accounts.delete(email);
      endSessionsOf(email);
      emails.push({ kind: 'account-deleted', to: email });
      res.writeHead(204, {
        'Set-Cookie': CLEARED_SESSION_COOKIE,
      });
      return void res.end();
    }

    // (04-api-sessoes)
    if (path === '/api/v1/users/me/sessions') {
      const own = currentSession();
      if (!own) return unauthorized();
      const others = liveSessionsOf(own.email).filter(
        (session) => session !== own,
      );
      if (method === 'GET') {
        others.sort((a, b) => b.lastActiveAt.localeCompare(a.lastActiveAt));
        const body: Schemas['SessionListResponse'] = {
          // As the API: named fields, the email and `ended` left out.
          items: [own, ...others].map((session) => ({
            id: session.id,
            current: session === own,
            browser: session.browser,
            os: session.os,
            createdAt: session.createdAt,
            lastActiveAt: session.lastActiveAt,
          })),
        };
        return json(200, body);
      }
      if (method === 'DELETE') {
        for (const session of others) session.ended = true;
        res.writeHead(204);
        return void res.end();
      }
    }
    const endedSession = /^\/api\/v1\/users\/me\/sessions\/([^/]+)$/.exec(path);
    if (endedSession && method === 'DELETE') {
      const own = currentSession();
      if (!own) return unauthorized();
      const sessionId = endedSession[1]!;
      if (!SESSION_ID.test(sessionId)) return invalid('sessionId');
      if (sessionId === own.id) {
        return problem(
          400,
          'current_session',
          'The session of the request is ended by signing out.',
        );
      }
      const ended = liveSessionsOf(own.email).find(
        ({ id }) => id === sessionId,
      );
      if (!ended)
        return problem(404, 'session_not_found', 'Session not found.');
      ended.ended = true;
      res.writeHead(204);
      return void res.end();
    }

    // 06-web-foto. In the order of the API: the session, the verified
    // email, then the body.
    if (path === '/api/v1/users/me/photo' && method === 'PUT') {
      const uploading = authenticate();
      if (!uploading) return unauthorized();
      if (!uploading.user.emailVerified) {
        return problem(403, 'email_unverified', 'Email is not verified.');
      }
      const image = await readImage(req);
      if (!image) return invalid('image');
      const refused = await takeNextUpload();
      if (refused) return problem(refused, ...UPLOAD_REFUSALS[refused]);
      lastUpload = image;
      updatePerson(uploading.user.email, {
        photoUrl: `${imagesUrl(req)}/${randomUUID()}.webp`,
      });
      return json(200, accounts.get(uploading.user.email)!.user);
    }
    if (path === '/api/v1/users/me/photo' && method === 'DELETE') {
      const removing = authenticate();
      if (!removing) return unauthorized();
      if (!removing.user.emailVerified) {
        return problem(403, 'email_unverified', 'Email is not verified.');
      }
      updatePerson(removing.user.email, { photoUrl: null });
      res.writeHead(204);
      return void res.end();
    }

    // 02-api-nome. No verified email needed.
    if (path === '/api/v1/users/me' && method === 'PATCH') {
      const current = authenticate();
      if (!current) return unauthorized();
      const { name } = await readJson(req);
      if (!isAccountName(name)) return invalid('name');
      updatePerson(current.user.email, { name: name.trim() });
      return json(200, accounts.get(current.user.email)!.user);
    }

    if (
      path === '/api/v1/organizations/invitations/preview' &&
      method === 'POST'
    ) {
      if (limitPreviews) return tooManyRequests();
      if (unavailablePreviews) {
        return problem(503, 'service_unavailable', 'The service is not ready.');
      }
      const invitation = findInvitation((await readJson(req)).token);
      if (!invitation) return invalidInvitationToken();
      const body: Schemas['InvitationPreviewResponse'] = {
        organizationName: organizationById(invitation.organizationId)!.name,
        email: invitation.email,
        role: invitation.role,
        expiresAt: invitation.expiresAt,
      };
      return json(200, body);
    }

    if (
      path === '/api/v1/organizations/invitations/accept' &&
      method === 'POST'
    ) {
      const accepting = authenticate();
      if (!accepting) return unauthorized();
      const { email } = accepting.user;
      const invitation = consumeInvitation((await readJson(req)).token, email);
      if (!invitation) return;
      // As the API: a member keeps their role.
      if (!organizationOf(invitation, email)) join(invitation, email);
      // The invitation proves the email.
      accepting.user = { ...accepting.user, emailVerified: true };
      return json(200, organizationOf(invitation, email));
    }

    if (path === '/api/v1/organizations' && method === 'GET') {
      const reading = authenticate();
      if (!reading) return unauthorized();
      // As `pageQuerySchema` of the API.
      const limit = Number(query.get('limit') ?? 20);
      const cursor = query.get('cursor') ?? undefined;
      const refused: string[] = [];
      if (!Number.isInteger(limit) || limit < 1 || limit > 100) {
        refused.push('limit');
      }
      if (cursor !== undefined && !UUID.test(cursor)) refused.push('cursor');
      if (refused.length > 0) return invalid(...refused);
      const after = organizations
        .filter(({ id }) => cursor === undefined || id > cursor)
        .flatMap((each) => asSeenBy(each, reading.user.email) ?? [])
        .toSorted((a, b) => (a.id < b.id ? -1 : 1));
      const items = after.slice(0, limit);
      const body: OrganizationPage = {
        items,
        nextCursor: after.length > limit ? items[limit - 1].id : null,
      };
      return json(200, body);
    }

    // 002-criar-organizacao. In the order of the API: the session, the
    // verified email, the limit, then the body.
    if (path === '/api/v1/organizations' && method === 'POST') {
      const creating = authenticate();
      if (!creating) return unauthorized();
      if (!creating.user.emailVerified) {
        return problem(403, 'email_unverified', 'Email is not verified.');
      }
      if (limitNextCreation) {
        limitNextCreation = false;
        return tooManyRequests();
      }
      const { name } = await readJson(req);
      if (!isOrganizationName(name)) return invalid('name');
      const { email } = creating.user;
      const now = new Date().toISOString();
      const created = addOrganization(
        name.trim(),
        [{ email, role: 'owner', joinedAt: now }],
        now,
      );
      return json(201, asSeenBy(created, email));
    }

    /**
     * The organization of `id` and the role in it of the account of the
     * session, after the checks of the API: the session, then the id. When
     * either fails, or the account is not a member, answers why: `undefined`.
     */
    const readOrganization = (id: string) => {
      const reading = authenticate();
      if (!reading) return void unauthorized();
      if (!UUID.test(id)) return void invalid('organizationId');
      const found = organizationById(id);
      const viewed = asSeenBy(found, reading.user.email);
      // Whether it does not exist or the account is not a member: the same.
      if (!found || !viewed) {
        return void problem(
          404,
          'organization_not_found',
          'Organization not found.',
        );
      }
      return { found, viewed };
    };

    const organization = /^\/api\/v1\/organizations\/([^/]+)$/.exec(path);
    if (organization && method === 'GET') {
      const read = readOrganization(organization[1]);
      return read && json(200, read.viewed);
    }

    // 03-renomear. In the order of the API: the session, the verified
    // email, the body, the membership, then the role.
    if (organization && method === 'PATCH') {
      const renaming = authenticate();
      if (!renaming) return unauthorized();
      if (!renaming.user.emailVerified) {
        return problem(403, 'email_unverified', 'Email is not verified.');
      }
      const { name } = await readJson(req);
      if (!isOrganizationName(name)) return invalid('name');
      const read = readOrganization(organization[1]);
      if (!read) return;
      if (read.viewed.role === 'member') {
        return problem(403, 'forbidden', 'Forbidden.');
      }
      read.found.name = name.trim();
      read.found.updatedAt = new Date().toISOString();
      return json(200, asSeenBy(read.found, renaming.user.email));
    }

    // 03-api-propriedade. In the order of the API: the session, the
    // verified email, the membership, then the role.
    if (organization && method === 'DELETE') {
      const deleting = authenticate();
      if (!deleting) return unauthorized();
      if (!deleting.user.emailVerified) {
        return problem(403, 'email_unverified', 'Email is not verified.');
      }
      const read = readOrganization(organization[1]);
      if (!read) return;
      if (read.viewed.role !== 'owner') {
        return problem(403, 'forbidden', 'Forbidden.');
      }
      organizations = organizations.filter((each) => each !== read.found);
      tasks = tasks.filter((each) => each.organizationId !== read.found.id);
      dropInvitationsWhere((each) => each.organizationId === read.found.id);
      res.writeHead(204);
      return void res.end();
    }

    // 07-web-logo. In the order of the API: the session, the verified
    // email, the body, the membership, the role, then the bucket.
    const logo = /^\/api\/v1\/organizations\/([^/]+)\/logo$/.exec(path);
    if (logo && method === 'PUT') {
      const uploading = authenticate();
      if (!uploading) return unauthorized();
      if (!uploading.user.emailVerified) {
        return problem(403, 'email_unverified', 'Email is not verified.');
      }
      const image = await readImage(req);
      if (!image) return invalid('image');
      const read = readOrganization(logo[1]);
      if (!read) return;
      if (read.viewed.role === 'member') {
        return problem(403, 'forbidden', 'Forbidden.');
      }
      const refused = await takeNextUpload();
      if (refused) return problem(refused, ...UPLOAD_REFUSALS[refused]);
      lastUpload = image;
      read.found.logoUrl = `${imagesUrl(req)}/${randomUUID()}.webp`;
      read.found.updatedAt = new Date().toISOString();
      return json(200, asSeenBy(read.found, uploading.user.email));
    }
    if (logo && method === 'DELETE') {
      const removing = authenticate();
      if (!removing) return unauthorized();
      if (!removing.user.emailVerified) {
        return problem(403, 'email_unverified', 'Email is not verified.');
      }
      const read = readOrganization(logo[1]);
      if (!read) return;
      if (read.viewed.role === 'member') {
        return problem(403, 'forbidden', 'Forbidden.');
      }
      read.found.logoUrl = null;
      res.writeHead(204);
      return void res.end();
    }

    // 03-api-propriedade. In the order of the API: the session, the
    // verified email, the body, the membership, the role, the member, then
    // whether they already are an owner.
    const transfer = /^\/api\/v1\/organizations\/([^/]+)\/transfer$/.exec(path);
    if (transfer && method === 'POST') {
      const transferring = authenticate();
      if (!transferring) return unauthorized();
      if (!transferring.user.emailVerified) {
        return problem(403, 'email_unverified', 'Email is not verified.');
      }
      const { userId } = await readJson(req);
      if (
        typeof userId !== 'string' ||
        !UUID.test(userId) ||
        userId === transferring.user.id
      ) {
        return invalid('userId');
      }
      const read = readOrganization(transfer[1]);
      if (!read) return;
      if (read.viewed.role !== 'owner') {
        return problem(403, 'forbidden', 'Forbidden.');
      }
      const target = read.found.members.find(
        ({ email }) => userIdOf(email) === userId,
      );
      if (!target) {
        return problem(404, 'member_not_found', 'Member not found.');
      }
      if (target.role === 'owner') {
        return problem(
          409,
          'already_owner',
          'The member is already an owner of the organization.',
        );
      }
      target.role = 'owner';
      const caller = read.found.members.find(
        ({ email }) => email === transferring.user.email,
      )!;
      caller.role = 'admin';
      // As the API: an admin no longer invites admins.
      dropInvitationsWhere(
        (each) =>
          each.organizationId === read.found.id &&
          each.invitedBy?.id === transferring.user.id &&
          each.role === 'admin',
      );
      return json(200, asSeenBy(read.found, transferring.user.email));
    }

    const members = /^\/api\/v1\/organizations\/([^/]+)\/members$/.exec(path);
    if (members && method === 'GET') {
      const read = readOrganization(members[1]);
      if (!read) return;
      const text = query.get('cursor');
      const cursor = text === null ? null : readMemberCursor(text);
      const limit = pageLimit(query.get('limit'));
      // The search of the tasks has the same rules.
      const q = taskSearch(query.get('q'));
      const refused = [
        ...(limit === undefined ? ['limit'] : []),
        ...(q === false ? ['q'] : []),
        ...(cursor === undefined ? ['cursor'] : []),
      ];
      if (refused.length > 0) return invalid(...refused);
      // In the order they joined, then of their `userId`, after the cursor.
      const after = read.found.members
        .filter(
          ({ email }) => !q || email.toLowerCase().includes(q.toLowerCase()),
        )
        .map(({ email, role, joinedAt }) => ({
          userId: userIdOf(email),
          email,
          name: nameOf(email),
          photoUrl: photoOf(email),
          role,
          joinedAt,
        }))
        .sort((a, b) => byJoining(joiningOf(a), joiningOf(b)))
        .filter((each) => !cursor || byJoining(joiningOf(each), cursor) > 0);
      const items = after.slice(0, limit);
      const body: MemberPage = {
        items,
        nextCursor:
          after.length > items.length ? memberCursor(items.at(-1)!) : null,
      };
      return json(200, body);
    }

    // 04-remover
    const member = /^\/api\/v1\/organizations\/([^/]+)\/members\/([^/]+)$/.exec(
      path,
    );
    if (member && method === 'DELETE') {
      const removing = authenticate();
      if (!removing) return unauthorized();
      // As the API: the guard of the verified email, before the ids.
      if (!removing.user.emailVerified) {
        return problem(403, 'email_unverified', 'The email is not verified.');
      }
      const [, organizationId, userId] = member;
      if (!UUID.test(userId)) return invalid('userId');
      const read = readOrganization(organizationId);
      if (!read) return;
      const removed = read.found.members.find(
        ({ email }) => userIdOf(email) === userId,
      );
      if (!removed) {
        return problem(404, 'member_not_found', 'Member not found.');
      }
      // As `OrganizationsPolicy.removeMember`.
      const { role } = read.viewed;
      if (!(
        role === 'owner' ||
        (role === 'admin' && removed.role === 'member')
      )) {
        return problem(403, 'forbidden', 'Forbidden.');
      }
      const owners = read.found.members.filter((each) => each.role === 'owner');
      if (removed.role === 'owner' && owners.length === 1) {
        return problem(
          409,
          'last_owner',
          'The organization must keep at least one owner.',
        );
      }
      read.found.members = read.found.members.filter(
        (each) => each !== removed,
      );
      unassign(read.found.id, removed.email);
      res.writeHead(204);
      return void res.end();
    }

    // 05-convidar
    const invitationsOf =
      /^\/api\/v1\/organizations\/([^/]+)\/invitations$/.exec(path);
    if (invitationsOf && method === 'GET') {
      const read = readOrganization(invitationsOf[1]);
      if (!read) return;
      const cursor = query.get('cursor');
      const limit = pageLimit(query.get('limit'));
      if (limit === undefined) return invalid('limit');
      if (cursor !== null && !UUID.test(cursor)) return invalid('cursor');
      // As the `manageInvitations` ability of the API.
      if (invitableRoles(read.viewed.role).length === 0) {
        return problem(403, 'forbidden', 'Forbidden.');
      }
      // The pending ones that did not expire, in the order of their ids.
      const after = [...invitations.values()]
        .filter(
          (invitation) =>
            invitation.organizationId === read.found.id &&
            isPending(invitation) &&
            (cursor === null || invitation.id > cursor),
        )
        .sort((a, b) => (a.id < b.id ? -1 : 1))
        .map(toInvitationResponse);
      const items = after.slice(0, limit);
      const body: InvitationPage = {
        items,
        nextCursor: after.length > items.length ? items.at(-1)!.id : null,
      };
      return json(200, body);
    }
    if (invitationsOf && method === 'POST') {
      const inviting = authenticate();
      if (!inviting) return unauthorized();
      // As `@Authenticate({ verifiedEmail: true })`: before the body.
      if (!inviting.user.emailVerified) {
        return problem(403, 'email_unverified', 'Verify your email first.');
      }
      const { email, role } = await readJson(req);
      const refused: string[] = [];
      if (!UUID.test(invitationsOf[1])) refused.push('organizationId');
      if (
        typeof email !== 'string' ||
        email.length > 254 ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
      ) {
        refused.push('email');
      }
      if (role !== 'admin' && role !== 'member') refused.push('role');
      if (refused.length > 0) return invalid(...refused);
      const read = readOrganization(invitationsOf[1]);
      if (!read) return;
      if (
        !invitableRoles(read.viewed.role).includes(role as Invitation['role'])
      ) {
        return problem(403, 'forbidden', 'Forbidden.');
      }
      // Kept in lower case, as the API.
      const invited = (email as string).toLowerCase();
      if (read.found.members.some((member) => member.email === invited)) {
        return problem(
          409,
          'already_member',
          'The email already belongs to a member.',
        );
      }
      const fields = {
        organizationId: read.found.id,
        email: invited,
        role: role as Invitation['role'],
        invitedBy: personOf(inviting.user.email),
        expiresAt: new Date(Date.now() + INVITATION_LIFETIME_MS).toISOString(),
      };
      if (failNextInvitation) {
        // As the API: the invitation before was replaced, and the new one
        // is deleted. None stays.
        failNextInvitation = false;
        dropInvitation(fields.organizationId, fields.email);
        return problem(
          503,
          'email_delivery_failed',
          'The invitation email could not be sent.',
        );
      }
      return json(
        201,
        toInvitationResponse(storeInvitation(fields).invitation),
      );
    }

    // 06-papeis. In the order of the API: the session, the verified email,
    // the ids and the body, the membership, the role, the member, then the
    // last owner.
    if (member && method === 'PATCH') {
      const changing = authenticate();
      if (!changing) return unauthorized();
      if (!changing.user.emailVerified) {
        return problem(403, 'email_unverified', 'The email is not verified.');
      }
      const [, organizationId, userId] = member;
      const { role } = await readJson(req);
      const refused: string[] = [];
      if (!UUID.test(userId)) refused.push('userId');
      if (!isRole(role)) {
        refused.push('role');
      }
      if (refused.length > 0) return invalid(...refused);
      const read = readOrganization(organizationId);
      if (!read) return;
      // As `OrganizationsPolicy.changeMemberRole`.
      if (read.viewed.role !== 'owner') {
        return problem(403, 'forbidden', 'Forbidden.');
      }
      const changed = read.found.members.find(
        ({ email }) => userIdOf(email) === userId,
      );
      if (!changed) {
        return problem(404, 'member_not_found', 'Member not found.');
      }
      const owners = read.found.members.filter((each) => each.role === 'owner');
      if (changed.role === 'owner' && role !== 'owner' && owners.length === 1) {
        return problem(
          409,
          'last_owner',
          'The organization must keep at least one owner.',
        );
      }
      changed.role = role as Role;
      const body: Schemas['MemberResponse'] = {
        userId,
        email: changed.email,
        name: nameOf(changed.email),
        photoUrl: photoOf(changed.email),
        role: changed.role,
        joinedAt: changed.joinedAt,
      };
      return json(200, body);
    }

    // 07-sair. In the order of the API: the session, the id, the
    // membership, then the last owner. No verified email needed.
    const membership = /^\/api\/v1\/organizations\/([^/]+)\/membership$/.exec(
      path,
    );
    if (membership && method === 'DELETE') {
      const leaving = authenticate();
      if (!leaving) return unauthorized();
      const read = readOrganization(membership[1]);
      if (!read) return;
      const owners = read.found.members.filter((each) => each.role === 'owner');
      if (read.viewed.role === 'owner' && owners.length === 1) {
        return problem(
          409,
          'last_owner',
          'The organization must keep at least one owner.',
        );
      }
      read.found.members = read.found.members.filter(
        ({ email }) => email !== leaving.user.email,
      );
      unassign(read.found.id, leaving.user.email);
      res.writeHead(204);
      return void res.end();
    }

    // 08-cancelar-convite. In the order of the API: the session, the
    // verified email, the ids, the membership, the role, then the invitation.
    const invitation =
      /^\/api\/v1\/organizations\/([^/]+)\/invitations\/([^/]+)$/.exec(path);
    if (invitation && method === 'DELETE') {
      const cancelling = authenticate();
      if (!cancelling) return unauthorized();
      if (!cancelling.user.emailVerified) {
        return problem(403, 'email_unverified', 'Verify your email first.');
      }
      const [, organizationId, id] = invitation;
      if (!UUID.test(id)) return invalid('invitationId');
      const read = readOrganization(organizationId);
      if (!read) return;
      // As the `manageInvitations` ability of the API.
      if (invitableRoles(read.viewed.role).length === 0) {
        return problem(403, 'forbidden', 'Forbidden.');
      }
      const cancelled = [...invitations].find(
        ([, each]) => each.id === id && each.organizationId === read.found.id,
      );
      if (!cancelled) {
        return problem(404, 'invitation_not_found', 'Invitation not found.');
      }
      invitations.delete(cancelled[0]);
      res.writeHead(204);
      return void res.end();
    }

    // 03-listar-tarefas. In the order of the contract of the routes of the
    // tasks: the session, the verified email, the membership, then the id,
    // the body and the query.
    /**
     * The organization of `id` and the account of the session, a member of
     * it with the email verified. Otherwise answers why: `undefined`.
     */
    const readTasksOf = (id: string) => {
      const reading = authenticate();
      if (!reading) return void unauthorized();
      if (!reading.user.emailVerified) {
        return void problem(403, 'email_unverified', 'Email is not verified.');
      }
      const read = readOrganization(id);
      return read && { organizationId: read.found.id, user: reading.user };
    };
    const taskNotFound = () =>
      problem(404, 'task_not_found', 'Task not found.');
    /** Whether another task of the organization has the title. */
    const isTitleTaken = (
      organizationId: string,
      title: string | undefined,
      but?: FakeTask,
    ) =>
      tasks.some(
        (each) =>
          each !== but &&
          each.organizationId === organizationId &&
          each.title === title,
      );
    const titleTaken = () =>
      problem(
        409,
        'task_title_taken',
        'A task with this title already exists.',
      );
    const assigneeNotMember = () =>
      problem(
        422,
        'assignee_not_member',
        'The assignee is not a member of the organization.',
      );
    /** Whether `q`, as `taskSearch()` took it, finds the task. */
    const finds = (q: string | undefined, { title }: FakeTask) =>
      q === undefined || title.toLowerCase().includes(q.toLowerCase());

    const counts = /^\/api\/v1\/organizations\/([^/]+)\/tasks\/counts$/.exec(
      path,
    );
    if (counts && method === 'GET') {
      const read = readTasksOf(counts[1]);
      if (!read) return;
      const q = taskSearch(query.get('q'));
      if (q === false) return invalid('q');
      const found = tasks.filter(
        (each) => each.organizationId === read.organizationId && finds(q, each),
      );
      const count = (status: FakeTask['status']) =>
        found.filter((each) => each.status === status).length;
      const body: Schemas['TaskCountsResponse'] = {
        all: found.length,
        todo: count('todo'),
        doing: count('doing'),
        done: count('done'),
      };
      return json(200, body);
    }

    const tasksOf = /^\/api\/v1\/organizations\/([^/]+)\/tasks$/.exec(path);
    if (tasksOf && method === 'GET') {
      const read = readTasksOf(tasksOf[1]);
      if (!read) return;
      const status = query.get('status');
      const q = taskSearch(query.get('q'));
      const sort = query.get('sort') ?? 'newest';
      const text = query.get('cursor');
      const cursor = text === null ? undefined : readTaskCursor(text);
      const limit = pageLimit(query.get('limit'));
      const refused: string[] = [];
      if (limit === undefined) refused.push('limit');
      if (text !== null && !cursor) refused.push('cursor');
      if (status !== null && !isTaskStatus(status)) refused.push('status');
      if (q === false) refused.push('q');
      if (!isTaskSort(sort)) refused.push('sort');
      if (
        limit === undefined ||
        q === false ||
        !isTaskSort(sort) ||
        refused.length > 0
      ) {
        return invalid(...refused);
      }
      // A cursor of another order: as the `refine` of the API, once the
      // fields are valid.
      if (cursor && cursor.sort !== sort) return invalid('cursor');
      // In the order of `sort`, after the task of the cursor.
      const after = tasks
        .filter(
          (each) =>
            each.organizationId === read.organizationId &&
            (status === null || each.status === status) &&
            finds(q, each) &&
            (!cursor || compareTasks(sort, cursor, each) < 0),
        )
        .sort((a, b) => compareTasks(sort, a, b));
      const items = after.slice(0, limit);
      const body: TaskPage = {
        items: items.map(toTaskResponse),
        nextCursor:
          after.length > items.length ? taskCursor(sort, items.at(-1)!) : null,
      };
      return json(200, body);
    }
    if (tasksOf && method === 'POST') {
      const read = readTasksOf(tasksOf[1]);
      if (!read) return;
      const body = await readJson(req);
      const refused = invalidTaskFields(body, false);
      if (refused.length > 0) return invalid(...refused);
      const fields = taskFieldsOf(body);
      if (isTitleTaken(read.organizationId, fields.title)) return titleTaken();
      const { assigneeId } = fields;
      const assignee = assigneeId
        ? memberAsPerson(read.organizationId, ({ id }) => id === assigneeId)
        : null;
      if (assignee === undefined) return assigneeNotMember();
      return json(
        201,
        toTaskResponse(
          addTask(
            read.organizationId,
            fields,
            assignee,
            personOf(read.user.email),
            new Date().toISOString(),
          ),
        ),
      );
    }

    const task = /^\/api\/v1\/organizations\/([^/]+)\/tasks\/([^/]+)$/.exec(
      path,
    );
    if (task && ['GET', 'PATCH', 'DELETE'].includes(method)) {
      const [, organizationId, id] = task;
      const read = readTasksOf(organizationId);
      if (!read) return;
      const body = method === 'PATCH' ? await readJson(req) : {};
      const refused = method === 'PATCH' ? invalidTaskFields(body, true) : [];
      if (!UUID.test(id)) refused.unshift('id');
      if (refused.length > 0) return invalid(...refused);
      // The task of another organization: the same as none.
      const found = tasks.find(
        (each) => each.id === id && each.organizationId === read.organizationId,
      );
      if (!found) return taskNotFound();
      if (method === 'DELETE') {
        tasks = tasks.filter((each) => each !== found);
        res.writeHead(204);
        return void res.end();
      }
      if (method === 'PATCH') {
        const { assigneeId, ...fields } = taskFieldsOf(body);
        // The title the task already has is taken by none.
        if (isTitleTaken(read.organizationId, fields.title, found)) {
          return titleTaken();
        }
        if (assigneeId !== undefined) {
          // `null` takes the assignee away.
          const assignee =
            assigneeId === null
              ? null
              : memberAsPerson(
                  read.organizationId,
                  ({ id }) => id === assigneeId,
                );
          if (assignee === undefined) return assigneeNotMember();
          found.assignee = assignee;
        }
        Object.assign(found, fields, { updatedAt: new Date().toISOString() });
      }
      return json(200, toTaskResponse(found));
    }

    json(404, { error: 'Not found' });
  });
  await new Promise<void>((resolve) => server.listen(port, host, resolve));
  const { port: listening } = server.address() as AddressInfo;
  return {
    url: `http://${host}:${listening}`,
    setState: (next) => {
      state = next;
    },
    close: () =>
      new Promise((resolve, reject) => {
        server.closeAllConnections();
        server.close((error) => (error ? reject(error) : resolve()));
      }),
  };
}

// Run as a script, by the `webServer` of playwright.config.ts and, in a
// container, by test/image/smoke.sh, which sets HOST to be reachable.
if (import.meta.main) {
  const { url } = await startFakeApi(
    Number(process.env.PORT),
    process.env.HOST,
  );
  console.log(`Fake API listening on ${url}.`);
}
