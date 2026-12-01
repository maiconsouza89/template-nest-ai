import { PasswordResetService } from '@nestjs/authentication';
import type { NestNodeApplication } from '@nestjs/platform-node';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { DrizzleEmailTokenStore } from '../src/auth/email-token.store.js';
import { UsersService } from '../src/users/users.service.js';
import { createTestApp, mailbox, PROBLEM_JSON } from './create-test-app.js';

const PASSWORD = 'correct horse battery';
const NEW_PASSWORD = 'a brand new passphrase';
const HOUR_MS = 60 * 60 * 1000;

describe('Password reset (e2e)', () => {
  let app: NestNodeApplication;

  beforeAll(async () => {
    app = await createTestApp({ imports: [AppModule] });
  });

  beforeEach(() => {
    mailbox(app).clear();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  afterAll(async () => {
    await app.close();
  });

  const post = (path: string, body: object) =>
    request(app.getHttpServer()).post(`/api/v1/auth/${path}`).send(body);
  const register = (email: string) =>
    post('register', { email, password: PASSWORD }).expect(201);
  const login = (email: string, password: string) =>
    post('login', { email, password });
  const forgot = (email: string) => post('password/forgot', { email });
  const reset = (token: string, password = NEW_PASSWORD) =>
    post('password/reset', { token, password });
  /**
   * The email is sent after the answer: this resolves once the requests the
   * package still has in flight are done, mail sent or not.
   */
  const resetRequestsDone = () =>
    app.get(PasswordResetService).onModuleDestroy();
  const resetMail = (email: string) =>
    mailbox(app).assertSent({ to: email, template: 'password-reset' });
  /** Asks for a reset and resolves with the token of the link. */
  const requestToken = async (email: string): Promise<string> => {
    await forgot(email).expect(202);
    await resetRequestsDone();
    return resetMail(email).link('/reset-password').searchParams.get('token')!;
  };
  const expectInvalidToken = (res: request.Response) => {
    expect(res.status).toBe(422);
    expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
    expect(res.body.type).toBe('/problems/invalid_password_reset_token');
  };

  describe('POST /auth/password/forgot', () => {
    it('answers 202 and mails a link to the page that resets the password', async () => {
      await register('ana@example.com');

      const res = await forgot('Ana@Example.com').expect(202);

      expect(res.body).toEqual({});
      await resetRequestsDone();
      const mail = resetMail('ana@example.com');
      const link = mail.link('/reset-password');
      expect(mail.subject).toBe('Redefina a sua senha');
      expect(mail.text).toContain('1 hora ');
      expect(link.origin + link.pathname).toBe(
        'https://app.example.com/reset-password',
      );
      expect(link.searchParams.get('token')).toMatch(/^[\w-]{20,}$/);
    });

    it.each(['ghost@example.com', 'not an email'])(
      'answers the same 202 for "%s", and mails nothing',
      async (email) => {
        const res = await forgot(email).expect(202);

        expect(res.body).toEqual({});
        await resetRequestsDone();
        expect(mailbox(app).mails).toHaveLength(0);
      },
    );

    it('mails an account at most 3 links at a time, and still answers 202', async () => {
      await register('flood@example.com');
      const tokens = [
        await requestToken('flood@example.com'),
        await requestToken('flood@example.com'),
        await requestToken('flood@example.com'),
      ];
      mailbox(app).clear();

      await forgot('flood@example.com').expect(202);
      await resetRequestsDone();

      expect(mailbox(app).mails).toHaveLength(0);
      // The link that was not sent was deleted, not left waiting.
      const user = await app
        .get(UsersService)
        .findCredentialsByEmail('flood@example.com');
      await expect(
        app
          .get(DrizzleEmailTokenStore)
          .countPendingEmailTokens(user!.id, 'password-reset', new Date()),
      ).resolves.toBe(3);
      // The links already mailed still work, and using one makes room again.
      await reset(tokens[0]).expect(200);
      await requestToken('flood@example.com');
    });

    it('mails at most 3 links when the requests come together', async () => {
      await register('burst@example.com');
      mailbox(app).clear();

      await Promise.all(
        Array.from({ length: 6 }, () => forgot('burst@example.com')),
      );
      await resetRequestsDone();

      const sent = mailbox(app).filter({ template: 'password-reset' });
      expect(sent.length).toBeLessThanOrEqual(3);
      // Every link that was mailed works: none was dropped after the email.
      const [first] = sent;
      if (first) {
        const token = first.link('/reset-password').searchParams.get('token')!;
        await reset(token).expect(200);
      }
    });

    it('refuses a body without the email', async () => {
      const res = await post('password/forgot', {}).expect(400);

      expect(res.body.type).toBe('/problems/validation_error');
    });
  });

  describe('POST /auth/password/reset', () => {
    it('answers 200 and changes the password', async () => {
      await register('bia@example.com');
      const token = await requestToken('bia@example.com');

      const res = await reset(token).expect(200);

      expect(res.body).toEqual({ passwordReset: true });
      await login('bia@example.com', NEW_PASSWORD).expect(200);
      await login('bia@example.com', PASSWORD).expect(401);
    });

    it('revokes every refresh token of the account', async () => {
      await register('sessions@example.com');
      const first = await login('sessions@example.com', PASSWORD).expect(200);
      const second = await login('sessions@example.com', PASSWORD).expect(200);

      await reset(await requestToken('sessions@example.com')).expect(200);

      for (const { body } of [first, second]) {
        const res = await post('refresh', { refreshToken: body.refreshToken });
        expect(res.status).toBe(401);
        expect(res.body.type).toBe('/problems/invalid_refresh_token');
      }
    });

    it('marks the email verified: the link reached the address', async () => {
      await register('proof@example.com');

      await reset(await requestToken('proof@example.com')).expect(200);

      const { body } = await login('proof@example.com', NEW_PASSWORD);
      const me = await request(app.getHttpServer())
        .get('/api/v1/users/me')
        .set('Authorization', `Bearer ${body.accessToken}`)
        .expect(200);
      expect(me.body.emailVerified).toBe(true);
    });

    it('refuses a token that was already used', async () => {
      await register('once@example.com');
      const token = await requestToken('once@example.com');
      await reset(token).expect(200);

      expectInvalidToken(await reset(token, 'yet another passphrase'));
      await login('once@example.com', NEW_PASSWORD).expect(200);
    });

    it('refuses the other links of the account once one is used', async () => {
      await register('many@example.com');
      const first = await requestToken('many@example.com');
      const second = await requestToken('many@example.com');

      await reset(second).expect(200);

      expectInvalidToken(await reset(first, 'yet another passphrase'));
    });

    it('refuses a token after 1 hour', async () => {
      await register('late@example.com');
      const token = await requestToken('late@example.com');

      vi.useFakeTimers({ toFake: ['Date'], now: Date.now() + HOUR_MS + 1000 });

      expectInvalidToken(await reset(token));
      vi.useRealTimers();
      await login('late@example.com', PASSWORD).expect(200);
    });

    it('accepts a token just before 1 hour', async () => {
      await register('intime@example.com');
      const token = await requestToken('intime@example.com');

      vi.useFakeTimers({
        toFake: ['Date'],
        now: Date.now() + HOUR_MS - 60_000,
      });

      await reset(token).expect(200);
    });

    it('refuses a token it never issued', async () => {
      expectInvalidToken(await reset('a'.repeat(43)));
      expectInvalidToken(await reset('not a token'));
    });

    it.each([
      ['11 characters', 'a'.repeat(11)],
      ['129 characters', 'a'.repeat(129)],
    ])(
      'refuses a password of %s, and the link still works',
      async (_length, password) => {
        const email = `rules${password.length}@example.com`;
        await register(email);
        const token = await requestToken(email);

        const res = await reset(token, password).expect(400);

        expect(res.body.type).toBe('/problems/validation_error');
        expect(res.body.errors).toEqual([
          { path: 'password', message: expect.any(String) },
        ]);
        await reset(token).expect(200);
      },
    );

    it('changes nothing by GET: the token still works afterwards', async () => {
      await register('scanner@example.com');
      const token = await requestToken('scanner@example.com');

      await request(app.getHttpServer())
        .get(`/api/v1/auth/password/reset?token=${token}`)
        .expect(404);

      await reset(token).expect(200);
    });
  });
});
