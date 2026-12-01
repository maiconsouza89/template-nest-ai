import { TokenService } from '@nestjs/authentication';
import type { NestNodeApplication } from '@nestjs/platform-node';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { type UserAccount, UsersService } from '../src/users/users.service.js';
import { createTestApp, PROBLEM_JSON } from './create-test-app.js';

describe('Users (e2e)', () => {
  let app: NestNodeApplication;
  let admin: UserAccount;
  let adminToken: string;
  let user: UserAccount;
  let userToken: string;
  // Every account of the suite, in the order they were created.
  let accounts: UserAccount[];

  const tokenOf = async ({ id }: UserAccount): Promise<string> =>
    (await app.get(TokenService).issue(id)).accessToken;
  const get = (path: string, token?: string) => {
    const req = request(app.getHttpServer()).get(`/api/v1${path}`);
    return token ? req.set('Authorization', `Bearer ${token}`) : req;
  };

  beforeAll(async () => {
    app = await createTestApp({ imports: [AppModule] });
    const users = app.get(UsersService);
    const create = (email: string) =>
      users.create({ email, passwordHash: 'hash' });

    await create('admin@example.com');
    admin = await users.promoteToAdmin('admin@example.com');
    user = await create('user@example.com');
    accounts = [
      admin,
      user,
      await create('third@example.com'),
      await create('fourth@example.com'),
      await create('fifth@example.com'),
    ];
    adminToken = await tokenOf(admin);
    userToken = await tokenOf(user);
  });

  afterAll(async () => {
    await app.close();
  });

  describe('GET /users/me', () => {
    it('answers 200 with the signed-in user, without the password hash', async () => {
      const res = await get('/users/me', userToken).expect(200);

      expect(res.body).toEqual({
        id: user.id,
        email: 'user@example.com',
        emailVerified: false,
        role: 'user',
        createdAt: user.createdAt.toISOString(),
        updatedAt: user.updatedAt.toISOString(),
      });
    });

    it('answers 401 without a token', async () => {
      const res = await get('/users/me').expect(401);

      expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
      expect(res.headers['www-authenticate']).toBeDefined();
    });
  });

  describe('GET /users', () => {
    it('answers 200 to an admin, without the password hashes', async () => {
      const res = await get('/users', adminToken).expect(200);

      expect(res.body.nextCursor).toBeNull();
      expect(res.body.items).toHaveLength(accounts.length);
      expect(res.body.items[0]).toEqual({
        id: admin.id,
        email: 'admin@example.com',
        emailVerified: false,
        role: 'admin',
        createdAt: admin.createdAt.toISOString(),
        updatedAt: admin.updatedAt.toISOString(),
      });
    });

    it('answers 403 to a user', async () => {
      const res = await get('/users', userToken).expect(403);

      expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
      expect(res.body).toMatchObject({
        type: '/problems/forbidden',
        status: 403,
      });
    });

    it('answers 401 without a token', async () => {
      await get('/users').expect(401);
    });

    it('pages by cursor until nextCursor is null', async () => {
      const ids = accounts.map((account) => account.id);
      const idsOf = (body: { items: UserAccount[] }) =>
        body.items.map((item) => item.id);

      const first = await get('/users?limit=2', adminToken).expect(200);
      const second = await get(
        `/users?limit=2&cursor=${first.body.nextCursor}`,
        adminToken,
      ).expect(200);
      const third = await get(
        `/users?limit=2&cursor=${second.body.nextCursor}`,
        adminToken,
      ).expect(200);

      expect(idsOf(first.body)).toEqual(ids.slice(0, 2));
      expect(first.body.nextCursor).toBe(ids[1]);
      expect(idsOf(second.body)).toEqual(ids.slice(2, 4));
      expect(idsOf(third.body)).toEqual(ids.slice(4));
      expect(third.body.nextCursor).toBeNull();
    });

    // The other limits are in the spec of the schema.
    it.each(['0', '101'])(
      'refuses limit=%s with a validation error',
      async (limit) => {
        const res = await get(`/users?limit=${limit}`, adminToken).expect(400);

        expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
        expect(res.body.type).toBe('/problems/validation_error');
        expect(res.body.errors).toEqual([
          { path: 'limit', message: expect.any(String) },
        ]);
      },
    );

    it('refuses a cursor that is not an id', async () => {
      const res = await get('/users?cursor=abc', adminToken).expect(400);

      expect(res.body.errors).toEqual([
        { path: 'cursor', message: expect.any(String) },
      ]);
    });
  });
});
