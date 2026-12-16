import { PasswordResetService } from '@nestjs/authentication';
import { MailError } from '@nestjs/mail';
import type { NestNodeApplication } from '@nestjs/platform-node';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { userResponseSchema } from '../src/users/users.mapper.js';
import { UsersService } from '../src/users/users.service.js';
import { PasswordChangedNotifier } from '../src/auth/password-changed.notifier.js';
import {
  createTestApp,
  logs,
  mailbox,
  PROBLEM_JSON,
  sessionCookie,
  signIn,
} from './create-test-app.js';

const PASSWORD = 'correct horse battery';
const NEW_PASSWORD = 'a brand new passphrase';
const VERIFY_PAGE = '/verify-email';
const RESET_PAGE = '/reset-password';

describe('Authentication (e2e)', () => {
  let app: NestNodeApplication;

  // `cookie` as the web sends it back: `__Host-sid=<token>`.
  const post = (path: string, body?: object, cookie?: string) => {
    const req = request(app.getHttpServer()).post(`/api/v1/auth/${path}`);
    if (cookie) req.set('Cookie', cookie);
    return req.send(body);
  };
  const register = (email: string, password = PASSWORD) =>
    post('register', {
      name: 'Ana Souza',
      email,
      password,
      organizationName: 'Acme',
    });
  const login = (email: string, password = PASSWORD) =>
    post('login', { email, password });
  const me = (cookie: string) =>
    request(app.getHttpServer()).get('/api/v1/users/me').set('Cookie', cookie);
  // The session cookie a response sets, as the web keeps it: without its
  // attributes.
  const cookieOf = (res: request.Response): string => {
    const setCookie = [res.headers['set-cookie'] ?? []].flat() as string[];
    const session = setCookie.find((line) => line.startsWith('__Host-sid='));
    if (!session) throw new Error('No session cookie in the response.');
    return session.split(';')[0]!;
  };
  // The token of the link to `page` in the latest mail sent to the address.
  const mailedToken = (email: string, page: string): string =>
    mailbox(app)
      .assertSent({ to: email })
      .link(page)
      .searchParams.get('token')!;
  const forgot = async (email: string): Promise<void> => {
    await post('password/forgot', { email }).expect(202, '');
    // The mail is sent after the answer: wait for what the package has in flight.
    await app.get(PasswordResetService).onModuleDestroy();
  };
  // The notice of a new password is sent after the answer too.
  const passwordChangedMailsSent = () =>
    app.get(PasswordChangedNotifier).onModuleDestroy();

  const accountOf = (email: string) =>
    app.get(UsersService).findCredentialsByEmail(email);

  beforeAll(async () => {
    app = await createTestApp({ imports: [AppModule] });
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(() => {
    mailbox(app).clear();
  });

  describe('POST /auth/register', () => {
    it('answers 201 with the account, without the password hash', async () => {
      const res = await register('Ana@Example.com').expect(201);

      expect(res.body).toEqual({
        id: expect.any(String),
        email: 'ana@example.com',
        name: 'Ana Souza',
        emailVerified: false,
        role: 'user',
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      });
      userResponseSchema.parse(res.body);
    });

    it('mails a link to the page that verifies the address', async () => {
      await register('link@example.com').expect(201);

      const mail = mailbox(app).assertSent({ to: 'link@example.com' });
      const link = mail.link(VERIFY_PAGE);
      expect(mail.subject).toBe('Confirme o seu email');
      expect(mail.text).toContain('vale por 24 h ');
      expect(link.origin + link.pathname).toBe(
        'https://app.example.com/verify-email',
      );
    });

    it('answers 409 when the email already has an account', async () => {
      await register('taken@example.com').expect(201);

      const res = await register('TAKEN@example.com').expect(409);

      expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
      expect(res.body.type).toBe('/problems/email_already_registered');
    });

    it('creates an organization the account owns, named as sent', async () => {
      const { body: user } = await post('register', {
        name: 'Ana Souza',
        email: 'org@example.com',
        password: PASSWORD,
        organizationName: '  Acme  ',
      }).expect(201);
      const cookie = await sessionCookie(app, user.id);

      const res = await request(app.getHttpServer())
        .get('/api/v1/organizations')
        .set('Cookie', cookie)
        .expect(200);

      expect(res.body.items).toEqual([
        expect.objectContaining({ name: 'Acme', role: 'owner' }),
      ]);
    });

    it.each([
      ['with a blank organization name', { organizationName: '   ' }],
      [
        'with an organization name over 100 characters',
        { organizationName: 'a'.repeat(101) },
      ],
    ])(
      'answers 400 on the organization name alone %s',
      async (_, organization) => {
        const res = await post('register', {
          name: 'Ana Souza',
          email: 'no-org@example.com',
          password: PASSWORD,
          ...organization,
        }).expect(400);

        expect(res.body.type).toBe('/problems/validation_error');
        expect(res.body.errors).toEqual([
          { path: 'organizationName', message: expect.any(String) },
        ]);
      },
    );

    it.each([
      [
        'an organization name and an invitation token',
        { organizationName: 'Acme', invitationToken: 'token' },
      ],
    ])('answers 400 with %s', async (_, rest) => {
      const res = await post('register', {
        name: 'Ana Souza',
        email: 'form@example.com',
        password: PASSWORD,
        ...rest,
      }).expect(400);

      // Each form refuses the field of the other.
      expect(res.body.type).toBe('/problems/validation_error');
      expect(res.body.errors).toEqual([
        { path: 'invitationToken', message: expect.any(String) },
        { path: 'organizationName', message: expect.any(String) },
      ]);
      await expect(accountOf('form@example.com')).resolves.toBeUndefined();
    });

    it('CA-01 (005-conta-redesign): answers 201 to a sign-up with a name and no organization name, and the account owns "Minha organização"', async () => {
      const res = await post('register', {
        name: 'Ana Souza',
        email: 'minha@example.com',
        password: PASSWORD,
      }).expect(201);
      const cookie = await sessionCookie(app, res.body.id);

      const me = await request(app.getHttpServer())
        .get('/api/v1/users/me')
        .set('Cookie', cookie)
        .expect(200);
      const organizations = await request(app.getHttpServer())
        .get('/api/v1/organizations')
        .set('Cookie', cookie)
        .expect(200);

      expect(me.body).toMatchObject({
        email: 'minha@example.com',
        name: 'Ana Souza',
      });
      expect(organizations.body.items).toEqual([
        expect.objectContaining({
          name: 'Minha organização',
          role: 'owner',
          memberCount: 1,
        }),
      ]);
    });

    it('CA-02 (005-conta-redesign): answers 400 to a sign-up without a name, and creates no account', async () => {
      const res = await post('register', {
        email: 'nameless@example.com',
        password: PASSWORD,
        organizationName: 'Acme',
      }).expect(400);

      expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
      expect(res.body.type).toBe('/problems/validation_error');
      expect(res.body.errors).toEqual([
        { path: 'name', message: expect.any(String) },
      ]);
      await expect(accountOf('nameless@example.com')).resolves.toBeUndefined();
    });

    it.each([
      ['blank', '   '],
      ['over 100 characters', 'a'.repeat(101)],
    ])('answers 400 on the name when it is %s', async (_, name) => {
      const res = await post('register', {
        name,
        email: 'bad-name@example.com',
        password: PASSWORD,
      }).expect(400);

      expect(res.body.errors).toEqual([
        { path: 'name', message: expect.any(String) },
      ]);
    });

    it('stores the name trimmed', async () => {
      const res = await post('register', {
        name: '  Ana Souza  ',
        email: 'trimmed@example.com',
        password: PASSWORD,
      }).expect(201);

      expect(res.body.name).toBe('Ana Souza');
    });

    it('answers 400 on the field, from an invitation too', async () => {
      const res = await post('register', {
        name: 'Ana Souza',
        email: 'short@example.com',
        password: 'a'.repeat(11),
        invitationToken: 'token',
      }).expect(400);

      expect(res.body.errors).toEqual([
        { path: 'password', message: expect.any(String) },
      ]);
    });

    it('answers 400 for a password under 12 characters', async () => {
      const res = await register('short@example.com', 'a'.repeat(11)).expect(
        400,
      );

      expect(res.body.type).toBe('/problems/validation_error');
      expect(res.body.errors).toEqual([
        { path: 'password', message: expect.any(String) },
      ]);
    });
  });

  describe('POST /auth/login', () => {
    beforeAll(async () => {
      await register('login@example.com').expect(201);
    });

    it('answers 200 with the account, and sets the cookie of a session that signs in', async () => {
      const res = await login('Login@example.com').expect(200);

      expect(userResponseSchema.parse(res.body).email).toBe(
        'login@example.com',
      );
      const [setCookie] = [res.headers['set-cookie']].flat() as string[];
      expect(setCookie).toMatch(/^__Host-sid=[\w-]+; /);
      // The absolute lifetime of the session: 7 days.
      expect(setCookie).toContain('Max-Age=604800');
      expect(setCookie).toContain('Path=/');
      expect(setCookie).toContain('HttpOnly');
      expect(setCookie).toContain('Secure');
      expect(setCookie).toContain('SameSite=Lax');
      const account = await me(cookieOf(res)).expect(200);
      expect(account.body.email).toBe('login@example.com');
    });

    it('ends the session the request carried: against session fixation', async () => {
      const { cookie: before } = await signIn(app, 'fixation@example.com');

      const res = await post(
        'login',
        { email: 'login@example.com', password: PASSWORD },
        before,
      ).expect(200);

      await me(before).expect(401);
      await me(cookieOf(res)).expect(200);
    });

    it('answers the same 401 for a wrong password and an unknown email', async () => {
      const wrongPassword = await login(
        'login@example.com',
        'not the password',
      ).expect(401);
      const unknownEmail = await login('ghost@example.com').expect(401);

      expect(wrongPassword.headers['content-type']).toMatch(PROBLEM_JSON);
      expect(wrongPassword.body).toMatchObject({
        type: '/problems/invalid_credentials',
        detail: 'Invalid email or password.',
      });
      expect(unknownEmail.body).toEqual({
        ...wrongPassword.body,
        requestId: expect.any(String),
      });
    });

    it.each([
      ['that is not an address', 'not an email'],
      // The lookup cannot take the character: it would be a 500.
      ['with a NUL character', 'log\u0000in@example.com'],
    ])('answers 400 for an email %s', async (_case, email) => {
      const res = await login(email).expect(400);

      expect(res.body.type).toBe('/problems/validation_error');
      expect(res.body.errors[0].path).toBe('email');
    });
  });

  describe('POST /auth/logout', () => {
    it('answers 204, clears the cookie and ends the session at once', async () => {
      const { cookie } = await signIn(app, 'logout@example.com');

      const res = await post('logout', undefined, cookie).expect(204, '');

      expect([res.headers['set-cookie']].flat()).toEqual([
        expect.stringMatching(/^__Host-sid=; Max-Age=0; /),
      ]);
      await me(cookie).expect(401);
    });

    it('answers 401 without a session', async () => {
      const res = await post('logout').expect(401);

      expect(res.body.type).toBe('/problems/missing_credentials');
    });
  });

  // The web calls the API from its server, which sends neither `Origin` nor
  // `Sec-Fetch-Site`: every other test here passes that way. A browser that
  // sends a write from another site's page carries one of them.
  describe('a write from another origin', () => {
    it.each([
      ['Origin', 'https://evil.example'],
      ['Sec-Fetch-Site', 'cross-site'],
    ])(
      'answers 403 with %s of another site, and the session goes on',
      async (header, value) => {
        const { cookie } = await signIn(app, `csrf-${header}@example.com`);

        const res = await post('logout', undefined, cookie)
          .set(header, value)
          .expect(403);

        expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
        await me(cookie).expect(200);
      },
    );

    it('answers 403 to a login from another origin, and sets no cookie', async () => {
      const res = await post('login', {
        email: 'login@example.com',
        password: PASSWORD,
      })
        .set('Origin', 'https://evil.example')
        .expect(403);

      expect(res.headers['set-cookie']).toBeUndefined();
    });
  });

  describe('POST /auth/email/verify', () => {
    it('answers 200 and marks the email verified', async () => {
      const { body: user } = await register('verify@example.com').expect(201);
      const cookie = await sessionCookie(app, user.id);
      const token = mailedToken('verify@example.com', VERIFY_PAGE);

      await post('email/verify', { token }).expect(200, {
        emailVerified: true,
      });

      const account = await me(cookie).expect(200);
      expect(account.body.emailVerified).toBe(true);
    });

    it('answers 422 for a token that was already used', async () => {
      await register('once@example.com').expect(201);
      const token = mailedToken('once@example.com', VERIFY_PAGE);
      await post('email/verify', { token }).expect(200);

      const res = await post('email/verify', { token }).expect(422);

      expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
      expect(res.body.type).toBe('/problems/invalid_email_verification_token');
    });
  });

  describe('POST /auth/email/verification', () => {
    it('answers 202 and mails a new link, and the links sent before stop working', async () => {
      const { body: user } = await register('again@example.com').expect(201);
      const cookie = await sessionCookie(app, user.id);
      const first = mailedToken('again@example.com', VERIFY_PAGE);

      await post('email/verification', undefined, cookie).expect(202, '');

      const second = mailedToken('again@example.com', VERIFY_PAGE);
      await post('email/verify', { token: first }).expect(422);
      await post('email/verify', { token: second }).expect(200);
    });

    it('answers 401 without a session, and mails nothing', async () => {
      await post('email/verification').expect(401);

      expect(mailbox(app).mails).toHaveLength(0);
    });
  });

  describe('POST /auth/password/forgot', () => {
    it('answers 202 and mails a link to the page that resets the password', async () => {
      await signIn(app, 'forgot@example.com');

      await forgot('Forgot@Example.com');

      const mail = mailbox(app).assertSent({ to: 'forgot@example.com' });
      const link = mail.link(RESET_PAGE);
      expect(mail.subject).toBe('Redefina a sua senha');
      expect(mail.text).toContain('vale por 1 h ');
      expect(link.origin + link.pathname).toBe(
        'https://app.example.com/reset-password',
      );
    });

    it('answers the same 202 for an address with no account, and mails nothing', async () => {
      await forgot('ghost@example.com');

      expect(mailbox(app).mails).toHaveLength(0);
    });
  });

  describe('POST /auth/password/reset', () => {
    it('answers 200, changes the password and ends every session of the account', async () => {
      await register('reset@example.com').expect(201);
      const before = cookieOf(await login('reset@example.com').expect(200));
      await forgot('reset@example.com');
      const token = mailedToken('reset@example.com', RESET_PAGE);

      await post('password/reset', { token, password: NEW_PASSWORD }).expect(
        200,
        { passwordReset: true },
      );

      await login('reset@example.com', PASSWORD).expect(401);
      await me(before).expect(401);
      const after = cookieOf(
        await login('reset@example.com', NEW_PASSWORD).expect(200),
      );
      // The link reached the address, so the email is verified too.
      const account = await me(after).expect(200);
      expect(account.body.emailVerified).toBe(true);
    });

    it('mails that the password was changed, with no link', async () => {
      await signIn(app, 'notice@example.com');
      await forgot('notice@example.com');
      const token = mailedToken('notice@example.com', RESET_PAGE);
      mailbox(app).clear();

      await post('password/reset', { token, password: NEW_PASSWORD }).expect(
        200,
      );
      await passwordChangedMailsSent();

      const mail = mailbox(app).assertSent({ to: 'notice@example.com' });
      expect(mail.subject).toBe('Sua senha foi alterada');
      expect(mail.text).toContain('desconectados');
      expect(mail.html).not.toContain('href=');
    });

    it('keeps the new password and the answer when the notice cannot be mailed', async () => {
      const { userId } = await signIn(app, 'undelivered@example.com');
      await forgot('undelivered@example.com');
      const token = mailedToken('undelivered@example.com', RESET_PAGE);
      mailbox(app).clear();
      // Permanent, so the mailer does not try again.
      mailbox(app).failNext(
        new MailError('Mailbox unavailable', { permanent: true, code: 550 }),
      );

      await post('password/reset', { token, password: NEW_PASSWORD }).expect(
        200,
        { passwordReset: true },
      );
      await passwordChangedMailsSent();

      expect(mailbox(app).mails).toHaveLength(0);
      expect(
        logs(app).lines.some(
          (line) =>
            line.msg === 'Could not mail that the password was changed' &&
            line.userId === userId,
        ),
      ).toBe(true);
      await login('undelivered@example.com', NEW_PASSWORD).expect(200);
    });

    it('answers 400 for a password under 12 characters, and the link still works', async () => {
      await signIn(app, 'rules@example.com');
      await forgot('rules@example.com');
      const token = mailedToken('rules@example.com', RESET_PAGE);

      const res = await post('password/reset', {
        token,
        password: 'a'.repeat(11),
      }).expect(400);

      expect(res.body.errors[0].path).toBe('password');
      await post('password/reset', { token, password: NEW_PASSWORD }).expect(
        200,
      );
    });

    it('answers 422 for a token that was already used', async () => {
      await signIn(app, 'twice@example.com');
      await forgot('twice@example.com');
      const token = mailedToken('twice@example.com', RESET_PAGE);
      await post('password/reset', { token, password: NEW_PASSWORD }).expect(
        200,
      );

      const res = await post('password/reset', {
        token,
        password: 'yet another passphrase',
      }).expect(422);

      expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
      expect(res.body.type).toBe('/problems/invalid_password_reset_token');
      await login('twice@example.com', NEW_PASSWORD).expect(200);
    });
  });

  describe('OpenAPI', () => {
    it('documents the success responses, with their schema and example', async () => {
      const { body } = await request(app.getHttpServer())
        .get('/docs-json')
        .expect(200);
      const responses = (path: string) =>
        body.paths[`/api/v1/auth/${path}`].post.responses;

      expect(
        responses('register')['201'].content['application/json'].schema,
      ).toEqual({ $ref: '#/components/schemas/UserResponse' });
      expect(
        responses('login')['200'].content['application/json'].schema,
      ).toEqual({ $ref: '#/components/schemas/UserResponse' });
    });
  });

  // An unknown cookie is no credentials: browsers keep sending stale ones.
  it('answers 401 missing_credentials to a cookie it did not issue', async () => {
    const res = await me('__Host-sid=not-a-session').expect(401);

    expect(res.body.type).toBe('/problems/missing_credentials');
  });

  it.each([
    ['a user that no longer exists', '0198c0de-0000-7000-8000-000000000000'],
    ['a user id that is not a uuid', 'service-account'],
  ])('answers 401 to the session of %s', async (_case, userId) => {
    await me(await sessionCookie(app, userId)).expect(401);
  });

  it('boots in production, where the package refuses to keep sessions in memory', async () => {
    vi.stubEnv('NODE_ENV', 'production');
    onTestFinished(() => void vi.unstubAllEnvs());

    const production = await createTestApp({ imports: [AppModule] });

    await production.close();
  });
});
