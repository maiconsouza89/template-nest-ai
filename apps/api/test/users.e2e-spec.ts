import type { NestNodeApplication } from '@nestjs/platform-node';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { pageResponseSchema } from '../src/http/pagination.js';
import { userResponseSchema } from '../src/users/users.mapper.js';
import { UsersService } from '../src/users/users.service.js';
import { createTestApp, PROBLEM_JSON, signIn } from './create-test-app.js';

describe('Users (e2e)', () => {
  let app: NestNodeApplication;
  let admin: string;
  let user: string;

  const get = (path: string, token?: string) => {
    const req = request(app.getHttpServer()).get(`/api/v1${path}`);
    return token ? req.set('Cookie', token) : req;
  };

  beforeAll(async () => {
    app = await createTestApp({ imports: [AppModule] });
    ({ cookie: admin } = await signIn(app, 'admin@example.com'));
    await app.get(UsersService).promoteToAdmin('admin@example.com');
    ({ cookie: user } = await signIn(app, 'user@example.com', {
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
        name: null,
        photoUrl: null,
        emailVerified: false,
        role: 'user',
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      });
      userResponseSchema.parse(res.body);
    });

    it('answers 401 without a session', async () => {
      const res = await get('/users/me').expect(401);

      expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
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
          name: null,
          photoUrl: null,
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
      pageResponseSchema(userResponseSchema).parse(page.body);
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

  describe('PATCH /users/me', () => {
    let emails = 0;
    // A new account, signed in, of its own name or of none.
    const account = async (name?: string) => {
      const { cookie } = await signIn(app, `named${++emails}@example.com`, {
        name,
      });
      return cookie;
    };
    const patch = (body: object, token?: string) => {
      const req = request(app.getHttpServer()).patch('/api/v1/users/me');
      if (token) req.set('Cookie', token);
      return req.send(body);
    };

    it('CA-03 (005-conta-redesign): answers 200 with the name trimmed, and the account keeps it', async () => {
      const ana = await account();
      await get('/users/me', ana).expect(200, /"name":null/);

      const res = await patch({ name: '  Ana Souza  ' }, ana).expect(200);
      const me = await get('/users/me', ana).expect(200);

      expect(res.body).toMatchObject({ name: 'Ana Souza' });
      userResponseSchema.parse(res.body);
      expect(me.body.name).toBe('Ana Souza');
    });

    it('CA-04 (005-conta-redesign): answers 400 to a name of spaces, and the name stays', async () => {
      const ana = await account('Ana Souza');

      const res = await patch({ name: '   ' }, ana).expect(400);

      expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
      expect(res.body.type).toBe('/problems/validation_error');
      expect(res.body.errors).toEqual([
        { path: 'name', message: expect.any(String) },
      ]);
      const me = await get('/users/me', ana).expect(200);
      expect(me.body.name).toBe('Ana Souza');
    });

    it.each([
      ['no name', {}],
      ['an empty name', { name: '' }],
      ['a name of null', { name: null }],
      ['a name over 100 characters', { name: ` ${'a'.repeat(101)} ` }],
    ])('answers 400 to %s', async (_, body) => {
      const ana = await account('Ana Souza');

      const res = await patch(body, ana).expect(400);

      expect(res.body.errors[0].path).toBe('name');
      const me = await get('/users/me', ana).expect(200);
      expect(me.body.name).toBe('Ana Souza');
    });

    it('takes 100 characters once trimmed', async () => {
      const ana = await account();
      const name = 'a'.repeat(100);

      const res = await patch({ name: `  ${name}  ` }, ana).expect(200);

      expect(res.body.name).toBe(name);
    });

    it('answers 200 to an account whose email is not verified', async () => {
      const { cookie } = await signIn(app, 'unverified@example.com', {
        verified: false,
      });

      const res = await patch({ name: 'Usuário' }, cookie).expect(200);

      expect(res.body).toMatchObject({ name: 'Usuário', emailVerified: false });
    });

    it('answers 401 without a session', async () => {
      const res = await patch({ name: 'Ana' }).expect(401);

      expect(res.body.type).toBe('/problems/missing_credentials');
    });
  });

  describe('OpenAPI', () => {
    it('documents the success responses, with their schema and example', async () => {
      const { body } = await request(app.getHttpServer())
        .get('/docs-json')
        .expect(200);

      expect(
        body.paths['/api/v1/users/me'].get.responses['200'].content[
          'application/json'
        ].schema,
      ).toEqual({ $ref: '#/components/schemas/UserResponse' });
      expect(
        body.paths['/api/v1/users'].get.responses['200'].content[
          'application/json'
        ].schema.properties.items.items,
      ).toEqual({ $ref: '#/components/schemas/UserResponse' });
      expect(
        body.paths['/api/v1/users/me'].patch.responses['200'].content[
          'application/json'
        ].schema,
      ).toEqual({ $ref: '#/components/schemas/UserResponse' });
      expect(body.components.schemas.UserResponse.example).toMatchObject({
        email: 'ana@example.com',
        name: 'Ana Souza',
        role: 'user',
      });
    });
  });
});
