import { PasswordHasher } from '@nestjs/authentication';
import type { NestNodeApplication } from '@nestjs/platform-node';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { PasswordChangedNotifier } from '../src/auth/password-changed.notifier.js';
import { UsersService } from '../src/users/users.service.js';
import {
  cookieOf,
  createTestApp,
  mailbox,
  PROBLEM_JSON,
  sessionCookie,
  signIn,
} from './create-test-app.js';

const PASSWORD = 'correct horse battery';
const NEW_PASSWORD = 'another long passphrase';

/** An account with `PASSWORD`, signed in: the `Cookie` header of it. */
async function signInWithPassword(
  app: NestNodeApplication,
  email: string,
  options?: { verified?: boolean },
): Promise<{ cookie: string; userId: string }> {
  const signedIn = await signIn(app, email, options);
  const hash = await app.get(PasswordHasher).hash(PASSWORD);
  await app
    .get(UsersService, { strict: false })
    .setPasswordHash(signedIn.userId, hash);
  return signedIn;
}

/** An account with `PASSWORD`, signed in on two browsers, A and B. */
async function signedInTwice(
  app: NestNodeApplication,
  email: string,
): Promise<{ a: string; b: string }> {
  const { cookie: a, userId } = await signInWithPassword(app, email);
  return { a, b: await sessionCookie(app, userId) };
}

const changePassword = (
  app: NestNodeApplication,
  cookie: string | undefined,
  body: object,
) => {
  const req = request(app.getHttpServer()).post('/api/v1/users/me/password');
  if (cookie) req.set('Cookie', cookie);
  return req.send(body);
};

describe('Account password (e2e)', () => {
  let app: NestNodeApplication;

  const change = (cookie: string | undefined, body: object) =>
    changePassword(app, cookie, body);
  const me = (cookie: string) =>
    request(app.getHttpServer()).get('/api/v1/users/me').set('Cookie', cookie);
  const login = (email: string, password: string) =>
    request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email, password });
  // The notice is sent after the answer.
  const passwordChangedMailsSent = () =>
    app.get(PasswordChangedNotifier).onModuleDestroy();

  beforeAll(async () => {
    app = await createTestApp({ imports: [AppModule] });
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    mailbox(app).clear();
  });

  it('CA-06: answers 204, keeps the session of the request under a new cookie and ends the others', async () => {
    const email = 'ca06@example.com';
    const { a, b } = await signedInTwice(app, email);

    const res = await change(a, {
      currentPassword: PASSWORD,
      newPassword: NEW_PASSWORD,
    }).expect(204, '');

    const rotated = cookieOf(res);
    expect(rotated).not.toBe(a);
    await me(rotated).expect(200);
    await me(a).expect(401);
    await me(b).expect(401);
    await login(email, NEW_PASSWORD).expect(200);
    await login(email, PASSWORD).expect(401);
  });

  it('CA-07: mails the account that its password was changed, the mail of the reset', async () => {
    const email = 'ca07@example.com';
    const { cookie } = await signInWithPassword(app, email);

    await change(cookie, {
      currentPassword: PASSWORD,
      newPassword: NEW_PASSWORD,
    }).expect(204);
    await passwordChangedMailsSent();

    const mail = mailbox(app).assertSent({ to: email });
    expect(mail.subject).toBe('Sua senha foi alterada');
    expect(mail.text).toContain('desconectados');
    expect(mail.html).not.toContain('href=');
  });

  it('CA-08: answers 422 invalid_password for a wrong current password, and changes nothing', async () => {
    const email = 'ca08@example.com';
    const { a, b } = await signedInTwice(app, email);

    const res = await change(a, {
      currentPassword: 'not the password',
      newPassword: NEW_PASSWORD,
    }).expect(422);

    expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
    expect(res.headers['set-cookie']).toBeUndefined();
    expect(res.body).toMatchObject({
      type: '/problems/invalid_password',
      status: 422,
      detail: 'The password is incorrect.',
      instance: '/api/v1/users/me/password',
    });
    await passwordChangedMailsSent();
    expect(mailbox(app).mails).toHaveLength(0);
    await me(a).expect(200);
    await me(b).expect(200);
    await login(email, PASSWORD).expect(200);
    await login(email, NEW_PASSWORD).expect(401);
  });

  it('accepts the current password as the new one (Q-006)', async () => {
    const { cookie } = await signInWithPassword(app, 'same@example.com');

    await change(cookie, {
      currentPassword: PASSWORD,
      newPassword: PASSWORD,
    }).expect(204);
  });

  it('does not ask for a verified email (Q-003)', async () => {
    const { cookie } = await signInWithPassword(app, 'unverified@example.com', {
      verified: false,
    });

    await change(cookie, {
      currentPassword: PASSWORD,
      newPassword: NEW_PASSWORD,
    }).expect(204);
  });

  describe('a body out of the rules', () => {
    let cookie: string;

    beforeAll(async () => {
      ({ cookie } = await signIn(app, 'invalid@example.com'));
    });

    it.each([
      ['a new password under 12 characters', { newPassword: 'too short' }],
      ['a new password over 128 characters', { newPassword: 'x'.repeat(129) }],
      ['no new password', { newPassword: undefined }],
      ['no current password', { currentPassword: undefined }],
    ])('answers 400 validation_error for %s', async (_case, fields) => {
      const res = await change(cookie, {
        currentPassword: PASSWORD,
        newPassword: NEW_PASSWORD,
        ...fields,
      }).expect(400);

      expect(res.body.type).toBe('/problems/validation_error');
    });
  });

  it('answers 401 without a session', async () => {
    await change(undefined, {
      currentPassword: PASSWORD,
      newPassword: NEW_PASSWORD,
    }).expect(401);
  });
});

describe('Account password, rate limited (e2e)', () => {
  let app: NestNodeApplication;

  beforeAll(async () => {
    app = await createTestApp({ imports: [AppModule] }, { rateLimit: true });
  });

  afterAll(async () => {
    await app.close();
  });

  it('CA-09: answers 429 with Retry-After to the 11th call of an account in a minute, whatever its IP', async () => {
    const { cookie } = await signInWithPassword(app, 'ca09@example.com');
    const attempt = (ip: string) =>
      changePassword(app, cookie, {
        currentPassword: 'wrong guess',
        newPassword: NEW_PASSWORD,
      }).set('X-Forwarded-For', ip);
    // From two addresses, taking turns: the limit counts the account.
    const ip = (i: number) => (i % 2 ? '203.0.113.1' : '203.0.113.2');
    for (let i = 0; i < 10; i++) await attempt(ip(i)).expect(422);

    const res = await attempt(ip(10)).expect(429);

    expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
    expect(Number(res.headers['retry-after'])).toBeGreaterThan(0);
    expect(res.body.type).toBe('/problems/too_many_requests');
  });
});
