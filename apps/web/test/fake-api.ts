import { randomUUID } from 'node:crypto';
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
//   POST /api/v1/auth/login     a new token pair, of a new family;
//   POST /api/v1/auth/refresh   exchanges a refresh token, once: one that
//                               comes back revokes its family;
//   POST /api/v1/auth/logout    revokes the family of the refresh token;
//   POST /api/v1/auth/email/verify        verifies the email of the account
//                               of a token of an email, once;
//   POST /api/v1/auth/email/verification  another verification email, which
//                               replaces the ones before: 3 for each account;
//   POST /api/v1/auth/password/forgot  a reset email, to an account that
//                               exists: 5 links, then 429;
//   POST /api/v1/auth/password/reset   sets the password of the account of a
//                               token of an email, once, revokes its families
//                               and sends the email that tells it;
//   GET  /api/v1/users/me       the account of the access token;
//   POST /api/v1/organizations/invitations/preview  the invitation of a
//                               token, without spending it;
//   POST /api/v1/organizations/invitations/accept   spends the invitation of
//                               a token, for the account of its email, which
//                               becomes a member, its email verified;
//   GET  /api/v1/organizations      the organizations of the account;
//   GET  /api/v1/organizations/:id  an organization the account is a member of.
// The authentication has state: accounts are created, tokens are issued,
// expire and are revoked, and emails are sent. So do the invitations.
//
// The tests drive it through the routes under `/__`:
//   POST   /__state  { "state" }      what the whole API answers:
//            ok             everything works;
//            database-down  `/ready` answers the 503 problem of the API;
//            offline        the socket closes with no response, as when the
//                           API is down.
//   POST   /__auth   { "expiresIn" }  seconds an access token lasts, from now on;
//   POST   /__auth   { "refuseNextLogin": true }  the next login answers 429;
//   POST   /__auth/revoke             revokes every family, as a password reset;
//   POST   /__auth/unverify { "email" }  the email of the account is no
//                                     longer verified;
//   POST   /__invitations { "email" }  ana, owner of Acme, invites `email`
//                                     as a member: the invitation email of it;
//   POST   /__invitations/cancel      cancels every invitation;
//   POST   /__invitations/limit       the preview answers 429, until the
//                                     next DELETE /__auth;
//   GET    /__auth                    the families, the emails sent, the
//                                     memberships and the requests received;
//   DELETE /__auth                    forgets tokens, families, emails,
//                                     invitations, memberships, requests and
//                                     the accounts created.

type Schemas = components['schemas'];
type User = Schemas['UserResponse'];
type TokenPair = Schemas['TokenPairResponse'];
type Problem = Schemas['ProblemDetails'];
type OrganizationPage =
  operations['OrganizationsController_list_api_v1']['responses'][200]['content']['application/json'];

export type FakeApiState = 'ok' | 'database-down' | 'offline';

const STATES: readonly string[] = ['ok', 'database-down', 'offline'];

/** A refresh token family: one login. */
export interface FakeFamily {
  email: string;
  revoked: boolean;
}

/** A request the API received, as the tests see it. */
export interface FakeRequest {
  method: string;
  path: string;
  headers: IncomingHttpHeaders;
}

/** An email the API sent: what Mailpit would show. */
export interface FakeEmail {
  kind:
    'email-verification' | 'password-reset' | 'password-changed' | 'invitation';
  to: string;
  /** The `token` of the link of the email; none in `password-changed`. */
  token?: string;
}

/** A member of the organization, by the email of the account. */
export interface FakeMembership {
  email: string;
  role: Schemas['OrganizationResponse']['role'];
}

/** What `GET /__auth` answers. */
export interface FakeAuthReport {
  families: FakeFamily[];
  emails: FakeEmail[];
  memberships: FakeMembership[];
  requests: FakeRequest[];
}

/** The organization of the scenarios of the specs, of which ana is the owner. */
export const FAKE_ORGANIZATION = {
  id: '0198c0de-0000-7000-8000-000000000010',
  name: 'Acme',
} as const;

const initialMemberships = (): FakeMembership[] => [
  { email: 'ana@example.com', role: 'owner' },
];

interface Invitation {
  email: string;
  role: Schemas['InvitationPreviewResponse']['role'];
}

/** The accounts that exist from the start: the ones of the scenarios of the specs. */
export const FAKE_ACCOUNTS = {
  'ana@example.com': 'senha-da-ana-123',
  'bia@example.com': 'senha-da-bia-123',
} as const satisfies Record<string, string>;

const DEFAULT_EXPIRES_IN = 900;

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
): Account => ({
  password,
  user: {
    id: `0198c0de-0000-7000-8000-${String(index + 1).padStart(12, '0')}`,
    email,
    emailVerified,
    role: 'user',
    createdAt: '2026-12-01T12:00:00.000Z',
    updatedAt: '2026-12-01T12:00:00.000Z',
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
const isNewPassword = (password: unknown) =>
  typeof password === 'string' &&
  password.length >= 12 &&
  password.length <= 128;

/**
 * The fields of a sign-up the API refuses, by the rules of
 * `apps/api/src/auth/auth.schemas.ts`.
 */
function invalidSignUpFields(body: Record<string, unknown>): string[] {
  const { email, password, organizationName, invitationToken } = body;
  const invalid: string[] = [];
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
    if (organizationName !== undefined) invalid.push('');
  } else if (
    typeof organizationName !== 'string' ||
    organizationName.trim() === '' ||
    organizationName.trim().length > 100
  ) {
    invalid.push('organizationName');
  }
  return invalid;
}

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
  let expiresIn = DEFAULT_EXPIRES_IN;
  let refuseNextLogin = false;
  let accounts = initialAccounts();
  let families: FakeFamily[] = [];
  let emails: FakeEmail[] = [];
  let requests: FakeRequest[] = [];
  let memberships = initialMemberships();
  // The preview answers the 429 of its limit, until the next reset.
  let limitPreviews = false;
  let resetRequests = 0;
  // By the token of an invitation still pending: who it is for.
  const invitations = new Map<string, Invitation>();
  /** Acme, with the role of `email` in it, when a member. */
  const organizationOf = (
    email: string,
  ): Schemas['OrganizationResponse'] | undefined => {
    const membership = memberships.find((member) => member.email === email);
    return (
      membership && {
        ...FAKE_ORGANIZATION,
        role: membership.role,
        createdAt: '2026-12-01T12:00:00.000Z',
        updatedAt: '2026-12-01T12:00:00.000Z',
      }
    );
  };
  /** The pending invitation of `token`, if any. */
  const findInvitation = (token: unknown) =>
    typeof token === 'string' ? invitations.get(token) : undefined;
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
  // By access token: whose it is and when it expires, in ms since 1970.
  const accessTokens = new Map<string, { email: string; expiresAt: number }>();
  // By refresh token: its family, and whether it was already exchanged.
  const refreshTokens = new Map<
    string,
    { family: FakeFamily; spent: boolean }
  >();
  /** What the API knows of the `refreshToken` of a body, if anything. */
  const findRefreshToken = ({ refreshToken }: Record<string, unknown>) =>
    typeof refreshToken === 'string'
      ? refreshTokens.get(refreshToken)
      : undefined;
  /** A new token pair of `family`, with the lifetime of the moment. */
  const issue = (family: FakeFamily): TokenPair => {
    const pair: TokenPair = {
      accessToken: randomUUID(),
      expiresIn,
      refreshToken: randomUUID(),
    };
    accessTokens.set(pair.accessToken, {
      email: family.email,
      expiresAt: Date.now() + expiresIn * 1000,
    });
    refreshTokens.set(pair.refreshToken, { family, spent: false });
    return pair;
  };

  const server: Server = createServer(async (req, res) => {
    const method = req.method ?? 'GET';
    const path = (req.url ?? '/').split('?')[0];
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
    const unauthorized = () =>
      problem(401, 'unauthorized', 'The access token is invalid.');
    const tooManyRequests = () =>
      problem(429, 'too_many_requests', 'Too many requests.');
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
    /** The account of the access token of the request, if still valid. */
    const authenticate = (): Account | undefined => {
      const token = req.headers.authorization?.replace(/^Bearer /, '');
      const access = token ? accessTokens.get(token) : undefined;
      return access && access.expiresAt > Date.now()
        ? accounts.get(access.email)
        : undefined;
    };

    // ── The routes the tests drive it through ─────────────────────────────
    if (path === '/__state' && method === 'POST') {
      const next = (await readJson(req)).state;
      if (typeof next !== 'string' || !STATES.includes(next)) {
        return json(400, { error: `Unknown state: ${String(next)}` });
      }
      state = next as FakeApiState;
      return json(200, { state });
    }
    if (path === '/__auth/revoke' && method === 'POST') {
      for (const family of families) family.revoked = true;
      return json(200, { families });
    }
    if (path === '/__auth/unverify' && method === 'POST') {
      const { email } = await readJson(req);
      const unverified =
        typeof email === 'string' ? accounts.get(email) : undefined;
      if (!unverified) return json(400, { error: `No account: ${email}` });
      unverified.user = { ...unverified.user, emailVerified: false };
      return json(200, unverified.user);
    }
    if (path === '/__invitations' && method === 'POST') {
      const { email } = await readJson(req);
      if (typeof email !== 'string') {
        return json(400, { error: 'Invite with an email.' });
      }
      // As the API: inviting again replaces the invitation.
      for (const [token, invitation] of invitations) {
        if (invitation.email === email) invitations.delete(token);
      }
      const token = randomUUID();
      invitations.set(token, { email, role: 'member' });
      emails.push({ kind: 'invitation', to: email, token });
      return json(201, { token });
    }
    if (path === '/__invitations/limit' && method === 'POST') {
      limitPreviews = true;
      return json(200, {});
    }
    if (path === '/__invitations/cancel' && method === 'POST') {
      invitations.clear();
      return json(200, {});
    }
    if (path === '/__auth') {
      if (method === 'POST') {
        const body = await readJson(req);
        if (typeof body.expiresIn === 'number') expiresIn = body.expiresIn;
        else if (body.refuseNextLogin === true) refuseNextLogin = true;
        else return json(400, { error: `Unknown: ${JSON.stringify(body)}` });
        return json(200, { expiresIn, refuseNextLogin });
      }
      if (method === 'DELETE') {
        expiresIn = DEFAULT_EXPIRES_IN;
        refuseNextLogin = false;
        accounts = initialAccounts();
        families = [];
        emails = [];
        requests = [];
        memberships = initialMemberships();
        limitPreviews = false;
        invitations.clear();
        resetRequests = 0;
        accessTokens.clear();
        refreshTokens.clear();
        verificationTokens.clear();
        resetTokens.clear();
      }
      const report: FakeAuthReport = {
        families,
        emails,
        memberships,
        requests,
      };
      return json(200, report);
    }

    // ── The API ───────────────────────────────────────────────────────────
    if (state === 'offline') return void req.socket.destroy();
    requests.push({ method, path, headers: req.headers });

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
      );
      accounts.set(email, created);
      if (invitation) {
        memberships.push({ email, role: invitation.role });
      } else {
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
      const family: FakeFamily = { email, revoked: false };
      families.push(family);
      return json(200, issue(family));
    }

    if (path === '/api/v1/auth/refresh' && method === 'POST') {
      const token = findRefreshToken(await readJson(req));
      // A spent token that comes back: two parties hold it.
      if (token?.spent) token.family.revoked = true;
      if (!token || token.spent || token.family.revoked) {
        return problem(401, 'invalid_refresh_token', 'Invalid refresh token.');
      }
      token.spent = true;
      return json(200, issue(token.family));
    }

    if (path === '/api/v1/auth/logout' && method === 'POST') {
      if (!authenticate()) return unauthorized();
      const token = findRefreshToken(await readJson(req));
      if (token) token.family.revoked = true;
      res.writeHead(204);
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
      for (const family of families) {
        if (family.email === email) family.revoked = true;
      }
      emails.push({ kind: 'password-changed', to: email });
      const body: Schemas['PasswordResetResponse'] = { passwordReset: true };
      return json(200, body);
    }

    if (path === '/api/v1/users/me' && method === 'GET') {
      const current = authenticate();
      return current ? json(200, current.user) : unauthorized();
    }

    if (
      path === '/api/v1/organizations/invitations/preview' &&
      method === 'POST'
    ) {
      if (limitPreviews) return tooManyRequests();
      const invitation = findInvitation((await readJson(req)).token);
      if (!invitation) return invalidInvitationToken();
      const body: Schemas['InvitationPreviewResponse'] = {
        organizationName: FAKE_ORGANIZATION.name,
        email: invitation.email,
        role: invitation.role,
        expiresAt: new Date(Date.now() + 7 * 86_400_000).toISOString(),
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
      if (!organizationOf(email)) {
        memberships.push({ email, role: invitation.role });
      }
      // The invitation proves the email.
      accepting.user = { ...accepting.user, emailVerified: true };
      return json(200, organizationOf(email));
    }

    if (path === '/api/v1/organizations' && method === 'GET') {
      const reading = authenticate();
      if (!reading) return unauthorized();
      const found = organizationOf(reading.user.email);
      const body: OrganizationPage = {
        items: found ? [found] : [],
        nextCursor: null,
      };
      return json(200, body);
    }

    const organization = /^\/api\/v1\/organizations\/([^/]+)$/.exec(path);
    if (organization && method === 'GET') {
      const reading = authenticate();
      if (!reading) return unauthorized();
      const found =
        organization[1] === FAKE_ORGANIZATION.id
          ? organizationOf(reading.user.email)
          : undefined;
      return found
        ? json(200, found)
        : problem(404, 'organization_not_found', 'Organization not found.');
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
