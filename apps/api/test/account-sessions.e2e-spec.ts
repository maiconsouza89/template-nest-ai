import { createHash } from 'node:crypto';
import { PasswordHasher } from '@nestjs/authentication';
import type { NestNodeApplication } from '@nestjs/platform-node';
import request from 'supertest';
import { sessionListResponseSchema } from '../src/account/account.mapper.js';
import { AppModule } from '../src/app.module.js';
import { sessions } from '../src/auth/sessions.table.js';
import { UsersService } from '../src/users/users.service.js';
import {
  cookieOf,
  createTestApp,
  PROBLEM_JSON,
  sessionCookie,
  signIn,
} from './create-test-app.js';
import { testDatabase } from './database/postgres-database.js';

const PASSWORD = 'correct horse battery';
const CHROME_ON_WINDOWS =
  'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36';
const UNKNOWN_AGENT = 'curl/8.5.0';
const SESSIONS = '/api/v1/users/me/sessions';

/** The id of the session of a cookie: the SHA-256 of its token, as the API keeps it. */
const sessionIdOf = (cookie: string) =>
  createHash('sha256')
    .update(cookie.slice(cookie.indexOf('=') + 1))
    .digest('base64url');

describe('Account sessions (e2e)', () => {
  let app: NestNodeApplication;

  const http = () => request(app.getHttpServer());
  const me = (cookie: string) =>
    http().get('/api/v1/users/me').set('Cookie', cookie);
  const list = (cookie: string) => http().get(SESSIONS).set('Cookie', cookie);
  const end = (cookie: string, sessionId: string) =>
    http().delete(`${SESSIONS}/${sessionId}`).set('Cookie', cookie);
  const endOthers = (cookie: string) =>
    http().delete(SESSIONS).set('Cookie', cookie);

  /** An account with `PASSWORD`, and no session. */
  async function account(email: string): Promise<string> {
    const passwordHash = await app.get(PasswordHasher).hash(PASSWORD);
    const users = app.get(UsersService, { strict: false });
    const { id } = await users.create({ email, passwordHash });
    await users.markEmailVerified(id, email);
    return id;
  }

  /** A login by the route, from a browser: the cookie of its session. */
  async function login(
    email: string,
    { userAgent = CHROME_ON_WINDOWS, ip = '203.0.113.7' } = {},
  ): Promise<string> {
    const res = await http()
      .post('/api/v1/auth/login')
      .set('User-Agent', userAgent)
      .set('X-Forwarded-For', ip)
      .send({ email, password: PASSWORD })
      .expect(200);
    return cookieOf(res);
  }

  beforeAll(async () => {
    // As behind the proxy of the web: the IP of the client is the forwarded one.
    app = await createTestApp(
      { imports: [AppModule] },
      { http: { trustProxy: true } },
    );
  });

  afterAll(async () => {
    await app.close();
  });

  it('CA-10 (005-conta-redesign): lists the live sessions, the one of the request first, with the browser and the system read from the user agent', async () => {
    const email = 'ca10@example.com';
    const userId = await account(email);
    const a = await login(email, {
      userAgent: CHROME_ON_WINDOWS,
      ip: '203.0.113.7',
    });
    const b = await login(email, {
      userAgent: UNKNOWN_AGENT,
      ip: '198.51.100.9',
    });

    const res = await list(b).expect(200);

    const body = sessionListResponseSchema.parse(res.body);
    expect(body.items).toEqual([
      expect.objectContaining({
        id: sessionIdOf(b),
        current: true,
        browser: null,
        os: null,
      }),
      expect.objectContaining({
        id: sessionIdOf(a),
        current: false,
        browser: 'Chrome',
        os: 'Windows',
      }),
    ]);
    for (const item of res.body.items as object[]) {
      expect(Object.keys(item).sort()).toEqual([
        'browser',
        'createdAt',
        'current',
        'id',
        'lastActiveAt',
        'os',
      ]);
    }
    expect(JSON.stringify(res.body)).not.toMatch(/203\.0\.113\.7|Mozilla|curl/);
    // What the API keeps of the login, and never answers.
    const rows = await testDatabase(app).select().from(sessions);
    const rowOfA = rows.find(({ id }) => id === sessionIdOf(a));
    expect(rowOfA).toMatchObject({
      userId,
      metadata: { userAgent: CHROME_ON_WINDOWS, ip: '203.0.113.7' },
    });
  });

  it('CA-11 (005-conta-redesign): ends another session of the account, which then gets 401', async () => {
    const email = 'ca11@example.com';
    await account(email);
    const a = await login(email);
    const b = await login(email);

    await end(a, sessionIdOf(b)).expect(204, '');

    await me(b).expect(401);
    await me(a).expect(200);
  });

  it('CA-12 (005-conta-redesign): answers 404 for the session of another account and 400 for the one of the request, ending neither', async () => {
    await account('ca12-ana@example.com');
    await account('ca12-bia@example.com');
    const a = await login('ca12-ana@example.com');
    const b = await login('ca12-bia@example.com');

    const other = await end(a, sessionIdOf(b)).expect(404);
    expect(other.headers['content-type']).toMatch(PROBLEM_JSON);
    expect(other.body).toMatchObject({
      type: '/problems/session_not_found',
      status: 404,
    });
    await me(b).expect(200);

    const own = await end(a, sessionIdOf(a)).expect(400);
    expect(own.headers['content-type']).toMatch(PROBLEM_JSON);
    expect(own.body).toMatchObject({
      type: '/problems/current_session',
      status: 400,
    });
    await me(a).expect(200);
  });

  it('CA-13 (005-conta-redesign): ends every other session of the account', async () => {
    const email = 'ca13@example.com';
    await account(email);
    const a = await login(email);
    const b = await login(email);
    const c = await login(email);
    expect((await list(a).expect(200)).body.items).toHaveLength(3);

    await endOthers(a).expect(204, '');

    const res = await list(a).expect(200);
    expect(res.body.items.map(({ id }: { id: string }) => id)).toEqual([
      sessionIdOf(a),
    ]);
    await me(b).expect(401);
    await me(c).expect(401);
  });

  it('answers 400 validation_error for a sessionId that is not a session id', async () => {
    const { cookie } = await signIn(app, 'malformed@example.com');

    const res = await end(cookie, 'not-a-session').expect(400);

    expect(res.body).toMatchObject({ type: '/problems/validation_error' });
  });

  it('answers 404 session_not_found for a session that does not exist or already ended', async () => {
    const { cookie, userId } = await signIn(app, 'unknown@example.com');
    const ended = await sessionCookie(app, userId);
    await end(cookie, sessionIdOf(ended)).expect(204);

    const again = await end(cookie, sessionIdOf(ended)).expect(404);
    expect(again.body).toMatchObject({ type: '/problems/session_not_found' });
    const unknown = await end(cookie, 'A'.repeat(43)).expect(404);
    expect(unknown.body).toMatchObject({ type: '/problems/session_not_found' });
  });

  it('answers 401 on every route without a session', async () => {
    await http().get(SESSIONS).expect(401);
    await http().delete(SESSIONS).expect(401);
    await http()
      .delete(`${SESSIONS}/${'A'.repeat(43)}`)
      .expect(401);
  });

  it('answers null browser and system for a session from before, with no user agent kept', async () => {
    const { cookie } = await signIn(app, 'before@example.com');

    const res = await list(cookie).expect(200);

    expect(res.body.items).toEqual([
      expect.objectContaining({ current: true, browser: null, os: null }),
    ]);
  });
});
