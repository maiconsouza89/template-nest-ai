import { CurrentUser, TokenService } from '@nestjs/authentication';
import { Controller, Get } from '@nestjs/common';
import type { NestNodeApplication } from '@nestjs/platform-node';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { type UserAccount, UsersService } from '../src/users/users.service.js';
import { createTestApp, PROBLEM_JSON } from './create-test-app.js';

const PASSWORD = 'correct horse battery';

// A route that declares nothing, so the global guard protects it.
@Controller('whoami')
class WhoAmIController {
  @Get()
  whoAmI(@CurrentUser() user: UserAccount) {
    return user;
  }
}

describe('Authentication (e2e)', () => {
  let app: NestNodeApplication;

  beforeAll(async () => {
    app = await createTestApp({
      imports: [AppModule],
      controllers: [WhoAmIController],
    });
  });

  afterAll(async () => {
    await app.close();
  });

  const http = () => request(app.getHttpServer());
  const register = (email: string, password = PASSWORD, extra = {}) =>
    http()
      .post('/api/v1/auth/register')
      .send({ email, password, ...extra });
  const login = (email: string, password = PASSWORD) =>
    http().post('/api/v1/auth/login').send({ email, password });
  const whoAmI = (token?: string) => {
    const req = http().get('/api/v1/whoami');
    return token ? req.set('Authorization', `Bearer ${token}`) : req;
  };
  const signIn = async (email: string): Promise<string> => {
    await register(email).expect(201);
    const { body } = await login(email).expect(200);
    return body.accessToken;
  };

  describe('POST /auth/register', () => {
    it('creates the account and answers 201 without the password hash', async () => {
      const res = await register('Ana@Example.com').expect(201);

      expect(res.body).toEqual({
        id: expect.any(String),
        email: 'ana@example.com',
        emailVerified: false,
        createdAt: expect.any(String),
      });
    });

    it('answers 409 when the email already has an account', async () => {
      await register('taken@example.com').expect(201);

      const res = await register('TAKEN@example.com').expect(409);

      expect(res.body.type).toBe('/problems/email_already_registered');
    });

    it.each([
      ['11 characters', 'a'.repeat(11)],
      ['129 characters', 'a'.repeat(129)],
    ])('refuses a password of %s', async (_length, password) => {
      const res = await register('short@example.com', password).expect(400);

      expect(res.body.type).toBe('/problems/validation_error');
      expect(res.body.errors).toEqual([
        { path: 'password', message: expect.any(String) },
      ]);
    });

    it.each([
      ['12 characters', 'min@example.com', 'a'.repeat(12)],
      // No rule about mixing kinds of characters.
      ['128 digits', 'max@example.com', '1'.repeat(128)],
    ])('accepts a password of %s', async (_length, email, password) => {
      await register(email, password).expect(201);
    });

    it('counts characters, not UTF-16 units', async () => {
      // 12 units, 6 characters.
      await register('emoji@example.com', '😀'.repeat(6)).expect(400);
      // 128 characters in 256 units.
      await register('emoji@example.com', '😀'.repeat(128)).expect(201);
    });

    it('refuses a password too long for the hasher once normalized', async () => {
      // One character that NFKC expands to 18.
      const res = await register('long@example.com', '\uFDFA'.repeat(128));

      expect(res.status).toBe(400);
      expect(res.body.type).toBe('/problems/validation_error');
    });

    it('refuses an invalid email', async () => {
      const res = await register('not-an-email').expect(400);

      expect(res.body.errors).toEqual([
        { path: 'email', message: expect.any(String) },
      ]);
    });

    it('ignores a role sent in the body', async () => {
      await register('eve@example.com', PASSWORD, { role: 'admin' }).expect(
        201,
      );
      const { body: tokens } = await login('eve@example.com').expect(200);
      const res = await whoAmI(tokens.accessToken).expect(200);

      expect(res.body.role).toBe('user');
    });
  });

  describe('POST /auth/login', () => {
    beforeAll(async () => {
      await register('login@example.com').expect(201);
    });

    it('answers 200 with an access token that lasts 15 minutes', async () => {
      const res = await login('Login@example.com').expect(200);

      expect(res.body).toEqual({
        accessToken: expect.any(String),
        expiresIn: 900,
      });
      const [header, payload] = res.body.accessToken
        .split('.', 2)
        .map((part: string) =>
          JSON.parse(Buffer.from(part, 'base64url').toString()),
        );
      expect(header.alg).toBe('HS256');
      // The token says who the user is and nothing about what they may do.
      expect(payload).not.toHaveProperty('role');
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
        title: 'Unauthorized',
        status: 401,
        detail: 'Invalid email or password.',
      });
      expect(unknownEmail.body).toEqual({
        ...wrongPassword.body,
        requestId: expect.any(String),
      });
    });

    it('does not apply the sign-up password rules', async () => {
      const res = await login('login@example.com', 'short').expect(401);

      expect(res.body.type).toBe('/problems/invalid_credentials');
    });
  });

  describe('a route that is not public', () => {
    it('answers 401 with WWW-Authenticate when there is no token', async () => {
      const res = await whoAmI().expect(401);

      expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
      expect(res.headers['www-authenticate']).toMatch(/^Bearer/);
      expect(res.body).toEqual({
        type: '/problems/missing_credentials',
        title: 'Unauthorized',
        status: 401,
        detail: 'Unauthorized',
        instance: '/api/v1/whoami',
        requestId: res.headers['x-request-id'],
      });
    });

    it('answers 401 with an invalid_token challenge for a bad token', async () => {
      const res = await whoAmI('not.a.token').expect(401);

      expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
      expect(res.headers['www-authenticate']).toContain(
        'error="invalid_token"',
      );
      expect(res.body.type).toBe('/problems/unauthorized');
    });

    it('gives the handler the user, without the password hash', async () => {
      const token = await signIn('me@example.com');

      const res = await whoAmI(token).expect(200);

      expect(res.body).toEqual({
        id: expect.any(String),
        email: 'me@example.com',
        emailVerified: false,
        role: 'user',
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      });
    });

    it('reads the role from the database on every request, not from the token', async () => {
      const token = await signIn('role@example.com');
      await whoAmI(token).expect(200, /"role":"user"/);

      await app.get(UsersService).promoteToAdmin('role@example.com');

      const res = await whoAmI(token).expect(200);
      expect(res.body.role).toBe('admin');
    });

    it('refuses a token whose subject is not a user id', async () => {
      const { accessToken } = await app
        .get(TokenService)
        .issue('service-account');

      await whoAmI(accessToken).expect(401);
    });

    it('refuses the token of a user that no longer exists', async () => {
      const { accessToken } = await app
        .get(TokenService)
        .issue('0198c0de-0000-7000-8000-000000000000');

      await whoAmI(accessToken).expect(401);
    });
  });

  describe('public routes', () => {
    it.each(['/health', '/ready', '/docs-json'])(
      'serves %s without a token',
      async (path) => {
        await http().get(path).expect(200);
      },
    );
  });
});
