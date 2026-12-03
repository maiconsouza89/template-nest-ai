import type { NestNodeApplication } from '@nestjs/platform-node';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { UsersService } from '../src/users/users.service.js';
import { createTestApp, PROBLEM_JSON, signIn } from './create-test-app.js';

describe('Users (e2e)', () => {
  let app: NestNodeApplication;
  let admin: string;
  let user: string;

  const get = (path: string, token?: string) => {
    const req = request(app.getHttpServer()).get(`/api/v1${path}`);
    return token ? req.auth(token, { type: 'bearer' }) : req;
  };

  beforeAll(async () => {
    app = await createTestApp({ imports: [AppModule] });
    ({ accessToken: admin } = await signIn(app, 'admin@example.com'));
    await app.get(UsersService).promoteToAdmin('admin@example.com');
    ({ accessToken: user } = await signIn(app, 'user@example.com', {
      verified: false,
    }));
  });

  afterAll(async () => {
    await app.close();
  });

  describe('GET /users/me', () => {
    it('answers 200 with the signed-in user, without the password hash', async () => {
      const res = await get('/users/me', user).expect(200);

      expect(res.body).toEqual({
        id: expect.any(String),
        email: 'user@example.com',
        emailVerified: false,
        role: 'user',
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      });
    });

    it('answers 401 without a token', async () => {
      const res = await get('/users/me').expect(401);

      expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
      expect(res.headers['www-authenticate']).toMatch(/^Bearer/);
      expect(res.body.type).toBe('/problems/missing_credentials');
    });
  });

  describe('GET /users', () => {
    it('answers 200 to an admin, a page at a time', async () => {
      const page = await get('/users?limit=1', admin).expect(200);
      const rest = await get(
        `/users?limit=1&cursor=${page.body.nextCursor}`,
        admin,
      ).expect(200);

      expect(page.body.items).toEqual([
        {
          id: page.body.nextCursor,
          email: 'admin@example.com',
          emailVerified: true,
          role: 'admin',
          createdAt: expect.any(String),
          updatedAt: expect.any(String),
        },
      ]);
      expect(rest.body).toMatchObject({
        items: [{ email: 'user@example.com' }],
        nextCursor: null,
      });
    });

    it.each([
      ['limit=0', 'limit'],
      ['limit=101', 'limit'],
      ['cursor=abc', 'cursor'],
    ])('answers 400 for ?%s', async (query, path) => {
      const res = await get(`/users?${query}`, admin).expect(400);

      expect(res.body.type).toBe('/problems/validation_error');
      expect(res.body.errors[0].path).toBe(path);
    });

    it('answers 403 to a user', async () => {
      const res = await get('/users', user).expect(403);

      expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
      expect(res.body).toMatchObject({
        type: '/problems/forbidden',
        status: 403,
      });
    });
  });
});
