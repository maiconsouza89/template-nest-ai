import { TokenService } from '@nestjs/authentication';
import type { NestNodeApplication } from '@nestjs/platform-node';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { UsersService } from '../src/users/users.service.js';
import { createTestApp, PROBLEM_JSON } from './create-test-app.js';

const NO_SUCH_ID = '0198c0de-0000-7000-8000-000000000000';
const NOT_FOUND = { type: '/problems/task_not_found', status: 404 };
const INVALID_ID = {
  type: '/problems/validation_error',
  status: 400,
  errors: [{ path: 'id', message: expect.any(String) }],
};
// An id no task has is a 404; one that is not a UUID is a 400.
const ID_CASES = [
  [404, NO_SUCH_ID, NOT_FOUND],
  [400, 'abc', INVALID_ID],
] as const;

describe('Tasks (e2e)', () => {
  let app: NestNodeApplication;
  let ana: string;
  let bia: string;
  let admin: string;
  let unverified: string;
  let titles = 0;

  const call = (
    method: 'get' | 'post' | 'patch' | 'delete',
    path: string,
    token?: string,
  ) => {
    const req = request(app.getHttpServer())[method](`/api/v1${path}`);
    return token ? req.set('Authorization', `Bearer ${token}`) : req;
  };
  const signIn = async (email: string, verified = true): Promise<string> => {
    const users = app.get(UsersService);
    const user = await users.create({ email, passwordHash: 'hash' });
    if (verified) await users.markEmailVerified(user.id, email);
    return (await app.get(TokenService).issue(user.id)).accessToken;
  };
  // A title no other task of the suite has.
  const createTask = async (token: string, body: object = {}) => {
    titles += 1;
    const res = await call('post', '/tasks', token)
      .send({ title: `Task ${titles}`, ...body })
      .expect(201);
    return res.body as { id: string; title: string; status: string };
  };

  beforeAll(async () => {
    app = await createTestApp({ imports: [AppModule] });
    ana = await signIn('ana@example.com');
    bia = await signIn('bia@example.com');
    admin = await signIn('admin@example.com');
    await app.get(UsersService).promoteToAdmin('admin@example.com');
    unverified = await signIn('new@example.com', false);
  });

  afterAll(async () => {
    await app.close();
  });

  describe('access', () => {
    const routes = [
      ['post', '/tasks'],
      ['get', '/tasks'],
      ['get', `/tasks/${NO_SUCH_ID}`],
      ['patch', `/tasks/${NO_SUCH_ID}`],
      ['delete', `/tasks/${NO_SUCH_ID}`],
    ] as const;

    it.each(routes)(
      '%s %s answers 401 without a token',
      async (method, path) => {
        const res = await call(method, path).expect(401);

        expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
        expect(res.headers['www-authenticate']).toBeDefined();
      },
    );

    it.each(routes)(
      '%s %s answers 403 email_unverified before the email is verified',
      async (method, path) => {
        const res = await call(method, path, unverified).expect(403);

        expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
        expect(res.body).toMatchObject({
          type: '/problems/email_unverified',
          status: 403,
        });
      },
    );
  });

  describe('POST /tasks', () => {
    it('answers 201 with the task, todo by default', async () => {
      const res = await call('post', '/tasks', ana)
        .send({ title: '  Write the report ' })
        .expect(201);

      expect(res.body).toEqual({
        id: expect.any(String),
        title: 'Write the report',
        description: null,
        status: 'todo',
        dueAt: null,
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      });
    });

    it('stores every field, with dueAt in UTC, and ignores the others', async () => {
      const res = await call('post', '/tasks', ana)
        .send({
          title: 'Send the report',
          description: 'To the whole team.',
          status: 'doing',
          dueAt: '2026-02-01T09:00:00-03:00',
          ownerId: NO_SUCH_ID,
        })
        .expect(201);

      expect(res.body).toMatchObject({
        description: 'To the whole team.',
        status: 'doing',
        dueAt: '2026-02-01T12:00:00.000Z',
      });
      expect(res.body).not.toHaveProperty('ownerId');
      await call('get', `/tasks/${res.body.id}`, ana).expect(200);
    });

    it('answers 409 when the user already has a task with the title', async () => {
      const { title } = await createTask(ana);

      const res = await call('post', '/tasks', ana).send({ title }).expect(409);

      expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
      expect(res.body).toMatchObject({
        type: '/problems/task_title_taken',
        status: 409,
      });
      // Another user is free to use it.
      await call('post', '/tasks', bia).send({ title }).expect(201);
    });

    it('refuses an invalid body, naming each field', async () => {
      const res = await call('post', '/tasks', ana)
        .send({ title: '', status: 'archived', dueAt: 'tomorrow' })
        .expect(400);

      expect(res.body.type).toBe('/problems/validation_error');
      expect(res.body.errors.map((e: { path: string }) => e.path)).toEqual([
        'title',
        'status',
        'dueAt',
      ]);
    });
  });

  describe('GET /tasks', () => {
    let token: string;
    let created: { id: string; status: string }[];
    const idsOf = (body: { items: { id: string }[] }) =>
      body.items.map((item) => item.id);

    beforeAll(async () => {
      // A user of its own, so the tasks of the other tests stay out.
      token = await signIn('lists@example.com');

      created = [];
      for (const status of ['todo', 'done', 'todo', 'doing', 'done']) {
        created.push(await createTask(token, { status }));
      }
      await createTask(bia);
    });

    it('answers 200 with the tasks of the user only, oldest first', async () => {
      const res = await call('get', '/tasks', token).expect(200);

      expect(idsOf(res.body)).toEqual(created.map((task) => task.id));
      expect(res.body.nextCursor).toBeNull();
      expect(res.body.items[0]).not.toHaveProperty('ownerId');
    });

    it('pages by cursor until nextCursor is null', async () => {
      const ids = created.map((task) => task.id);

      const first = await call('get', '/tasks?limit=2', token).expect(200);
      const second = await call(
        'get',
        `/tasks?limit=2&cursor=${first.body.nextCursor}`,
        token,
      ).expect(200);
      const third = await call(
        'get',
        `/tasks?limit=2&cursor=${second.body.nextCursor}`,
        token,
      ).expect(200);

      expect(idsOf(first.body)).toEqual(ids.slice(0, 2));
      expect(first.body.nextCursor).toBe(ids[1]);
      expect(idsOf(second.body)).toEqual(ids.slice(2, 4));
      expect(idsOf(third.body)).toEqual(ids.slice(4));
      expect(third.body.nextCursor).toBeNull();
    });

    it('filters by status, together with the cursor', async () => {
      const done = created
        .filter((task) => task.status === 'done')
        .map((task) => task.id);

      const first = await call(
        'get',
        '/tasks?status=done&limit=1',
        token,
      ).expect(200);
      const second = await call(
        'get',
        `/tasks?status=done&limit=1&cursor=${first.body.nextCursor}`,
        token,
      ).expect(200);

      expect(idsOf(first.body)).toEqual([done[0]]);
      expect(idsOf(second.body)).toEqual([done[1]]);
      expect(second.body.nextCursor).toBeNull();
    });

    it.each([
      ['status=archived', 'status'],
      ['limit=0', 'limit'],
      ['limit=101', 'limit'],
      ['cursor=abc', 'cursor'],
    ])('refuses ?%s with a validation error', async (query, path) => {
      const res = await call('get', `/tasks?${query}`, token).expect(400);

      expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
      expect(res.body.type).toBe('/problems/validation_error');
      expect(res.body.errors).toEqual([{ path, message: expect.any(String) }]);
    });
  });

  describe('GET /tasks/:id', () => {
    it('answers 200 with the task', async () => {
      const task = await createTask(ana);

      const res = await call('get', `/tasks/${task.id}`, ana).expect(200);

      expect(res.body).toEqual(task);
    });

    it('answers 404 for the task of another user, to an admin too', async () => {
      const task = await createTask(ana);

      const res = await call('get', `/tasks/${task.id}`, bia).expect(404);
      await call('get', `/tasks/${task.id}`, admin).expect(404);

      expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
      expect(res.body).toMatchObject(NOT_FOUND);
    });

    it.each(ID_CASES)('answers %s for the id %s', async (status, id, body) => {
      const res = await call('get', `/tasks/${id}`, ana).expect(status);

      expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
      expect(res.body).toMatchObject(body);
    });
  });

  describe('PATCH /tasks/:id', () => {
    it('answers 200 with the task, changing the given fields only', async () => {
      const task = await createTask(ana, { description: 'Keep me.' });

      const res = await call('patch', `/tasks/${task.id}`, ana)
        .send({ status: 'done', dueAt: '2026-02-01T12:00:00Z' })
        .expect(200);

      expect(res.body).toEqual({
        ...task,
        status: 'done',
        dueAt: '2026-02-01T12:00:00.000Z',
        updatedAt: expect.any(String),
      });
    });

    it.each(['title', 'description', 'status', 'dueAt'])(
      'refuses %s: null',
      async (field) => {
        const task = await createTask(ana);

        const res = await call('patch', `/tasks/${task.id}`, ana)
          .send({ [field]: null })
          .expect(400);

        expect(res.body.type).toBe('/problems/validation_error');
        expect(res.body.errors).toEqual([
          { path: field, message: expect.any(String) },
        ]);
      },
    );

    it('refuses a body that changes nothing', async () => {
      const task = await createTask(ana);

      const res = await call('patch', `/tasks/${task.id}`, ana)
        .send({})
        .expect(400);

      expect(res.body.type).toBe('/problems/validation_error');
    });

    it('answers 409 when the new title is of another task of the user', async () => {
      const taken = await createTask(ana);
      const task = await createTask(ana);

      const res = await call('patch', `/tasks/${task.id}`, ana)
        .send({ title: taken.title })
        .expect(409);

      expect(res.body.type).toBe('/problems/task_title_taken');
    });

    it('answers 404 for the task of another user, and changes nothing', async () => {
      const task = await createTask(ana);

      const res = await call('patch', `/tasks/${task.id}`, bia)
        .send({ status: 'done' })
        .expect(404);
      await call('patch', `/tasks/${task.id}`, admin)
        .send({ status: 'done' })
        .expect(404);

      expect(res.body).toMatchObject(NOT_FOUND);
      const kept = await call('get', `/tasks/${task.id}`, ana).expect(200);
      expect(kept.body).toEqual(task);
    });

    it.each(ID_CASES)('answers %s for the id %s', async (status, id, body) => {
      const res = await call('patch', `/tasks/${id}`, ana)
        .send({ status: 'done' })
        .expect(status);

      expect(res.body).toMatchObject(body);
    });
  });

  describe('DELETE /tasks/:id', () => {
    it('answers 204 with no body, and the task is gone', async () => {
      const task = await createTask(ana);

      const res = await call('delete', `/tasks/${task.id}`, ana).expect(204);

      expect(res.text).toBe('');
      await call('get', `/tasks/${task.id}`, ana).expect(404);
      await call('delete', `/tasks/${task.id}`, ana).expect(404);
    });

    it('answers 404 for the task of another user, and keeps it', async () => {
      const task = await createTask(ana);

      const res = await call('delete', `/tasks/${task.id}`, bia).expect(404);
      await call('delete', `/tasks/${task.id}`, admin).expect(404);

      expect(res.body).toMatchObject(NOT_FOUND);
      await call('get', `/tasks/${task.id}`, ana).expect(200);
    });

    it.each(ID_CASES)('answers %s for the id %s', async (status, id, body) => {
      const res = await call('delete', `/tasks/${id}`, ana).expect(status);

      expect(res.body).toMatchObject(body);
    });
  });
});
