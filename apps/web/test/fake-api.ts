import { randomUUID } from 'node:crypto';
import {
  createServer,
  type IncomingHttpHeaders,
  type IncomingMessage,
  type Server,
} from 'node:http';
import type { AddressInfo } from 'node:net';
import type { components } from '../src/lib/api/schema';

// A stand-in for the API, for the tests of the web. It answers the routes the
// web calls with the bodies of the API, typed by the generated schema:
//   GET  /health, /ready        the probes;
//   POST /api/v1/auth/login     a new token pair, of a new family;
//   POST /api/v1/auth/refresh   exchanges a refresh token, once: one that
//                               comes back revokes its family;
//   POST /api/v1/auth/logout    revokes the family of the refresh token;
//   GET  /api/v1/users/me       the account of the access token.
// The authentication has state: tokens are issued, expire and are revoked.
//
// The tests drive it through the routes under `/__`:
//   POST   /__state  { "state" }      what the whole API answers:
//            ok             everything works;
//            database-down  `/ready` answers the 503 problem of the API;
//            offline        the socket closes with no response, as when the
//                           API is down.
//   POST   /__auth   { "expiresIn" }  seconds an access token lasts, from now on;
//   POST   /__auth/revoke             revokes every family, as a password reset;
//   GET    /__auth                    the families and the requests received;
//   DELETE /__auth                    forgets tokens, families and requests.

type Schemas = components['schemas'];
type User = Schemas['UserResponse'];
type TokenPair = Schemas['TokenPairResponse'];
type Problem = Schemas['ProblemDetails'];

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

/** What `GET /__auth` answers. */
export interface FakeAuthReport {
  families: FakeFamily[];
  requests: FakeRequest[];
}

/** The accounts that exist: the ones of the scenarios of the specs. */
export const FAKE_ACCOUNTS = {
  'ana@example.com': 'senha-da-ana-123',
  'bia@example.com': 'senha-da-bia-123',
} as const satisfies Record<string, string>;

const DEFAULT_EXPIRES_IN = 900;

const LIVE = { status: 'ok', info: {}, error: {}, details: {} };
const DATABASE = { database: { status: 'up', responseTime: 3 } };
const READY = { status: 'ok', info: DATABASE, error: {}, details: DATABASE };

const user = (email: string, index: number): User => ({
  id: `0198c0de-0000-7000-8000-00000000000${index + 1}`,
  email,
  emailVerified: true,
  role: 'user',
  createdAt: '2026-12-01T12:00:00.000Z',
  updatedAt: '2026-12-01T12:00:00.000Z',
});

const USERS = new Map(
  Object.keys(FAKE_ACCOUNTS).map((email, index) => [email, user(email, index)]),
);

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
  let families: FakeFamily[] = [];
  let requests: FakeRequest[] = [];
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
    const problem = (status: number, code: string, detail: string) => {
      const body: Problem = {
        type: `/problems/${code}`,
        title: code,
        status,
        detail,
        instance: path,
        requestId: randomUUID(),
      };
      json(status, body, 'application/problem+json');
    };
    const unauthorized = () =>
      problem(401, 'unauthorized', 'The access token is invalid.');
    /** The email of the access token of the request, if it is still valid. */
    const authenticate = (): string | undefined => {
      const token = req.headers.authorization?.replace(/^Bearer /, '');
      const access = token ? accessTokens.get(token) : undefined;
      return access && access.expiresAt > Date.now() ? access.email : undefined;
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
    if (path === '/__auth') {
      if (method === 'POST') {
        const next = (await readJson(req)).expiresIn;
        if (typeof next !== 'number') {
          return json(400, { error: `Not a number: ${String(next)}` });
        }
        expiresIn = next;
        return json(200, { expiresIn });
      }
      if (method === 'DELETE') {
        expiresIn = DEFAULT_EXPIRES_IN;
        families = [];
        requests = [];
        accessTokens.clear();
        refreshTokens.clear();
      }
      const report: FakeAuthReport = { families, requests };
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

    if (path === '/api/v1/auth/login' && method === 'POST') {
      const { email, password } = await readJson(req);
      const known: Record<string, string> = FAKE_ACCOUNTS;
      if (
        typeof email !== 'string' ||
        typeof password !== 'string' ||
        known[email] !== password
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

    if (path === '/api/v1/users/me' && method === 'GET') {
      const account = USERS.get(authenticate() ?? '');
      return account ? json(200, account) : unauthorized();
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
