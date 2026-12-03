import type { NestNodeApplication } from '@nestjs/platform-node';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { createTestApp, PROBLEM_JSON, signIn } from './create-test-app.js';

const NOT_FOUND = { type: '/problems/task_not_found', status: 404 };

describe('Tasks (e2e)', () => {
  let app: NestNodeApplication;
  let ana: string;
  let bia: string;
  let titles = 0;

  const call = (
    method: 'get' | 'post' | 'patch' | 'delete',
    path: string,
    token?: string,
  ) => {
    const req = request(app.getHttpServer())[method](`/api/v1${path}`);
    return token ? req.auth(token, { type: 'bearer' }) : req;
  };
  // A new title each time: titles are unique per owner.
  const createTask = async (token: string, body: object = {}) => {
    titles += 1;
    const res = await call('post', '/tasks', token)
      .send({ title: `Task ${titles}`, ...body })
      .expect(201);
    return res.body as { id: string; title: string };
  };

  beforeAll(async () => {
    app = await createTestApp({ imports: [AppModule] });
    ({ accessToken: ana } = await signIn(app, 'ana@example.com'));
    ({ accessToken: bia } = await signIn(app, 'bia@example.com'));
  });

  afterAll(async () => {
    await app.close();
  });

  describe('access', () => {
    it('answers 401 without a token', async () => {
      const res = await call('get', '/tasks').expect(401);

      expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
      expect(res.headers['www-authenticate']).toMatch(/^Bearer/);
    });

    it('answers 403 email_unverified before the email is verified', async () => {
      const { accessToken } = await signIn(app, 'new@example.com', {
        verified: false,
      });

      const res = await call('get', '/tasks', accessToken).expect(403);

      expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
      expect(res.body.type).toBe('/problems/email_unverified');
    });
  });

  describe('POST /tasks', () => {
    it('answers 201 with the task, todo by default and the title trimmed', async () => {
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

    it('answers 409 when the user already has a task with the title', async () => {
      const { title } = await createTask(ana);

      const res = await call('post', '/tasks', ana).send({ title }).expect(409);

      expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
      expect(res.body.type).toBe('/problems/task_title_taken');
    });

    it('answers 400 for an invalid body, naming each field', async () => {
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
    it('answers 200 with the tasks of the user, a page at a time', async () => {
      // A user of its own, so the tasks of the other tests stay out.
      const { accessToken: token } = await signIn(app, 'lists@example.com');
      const first = await createTask(token, { status: 'done' });
      await createTask(token);
      const last = await createTask(token, { status: 'done' });
      await createTask(bia, { status: 'done' });

      const page = await call(
        'get',
        '/tasks?status=done&limit=1',
        token,
      ).expect(200);
      const rest = await call(
        'get',
        `/tasks?status=done&limit=1&cursor=${page.body.nextCursor}`,
        token,
      ).expect(200);

      expect(page.body).toMatchObject({
        items: [{ id: first.id }],
        nextCursor: first.id,
      });
      expect(rest.body).toMatchObject({
        items: [{ id: last.id }],
        nextCursor: null,
      });
    });
  });

  describe('GET /tasks/:id', () => {
    it('answers 200 with the task', async () => {
      const task = await createTask(ana);

      const res = await call('get', `/tasks/${task.id}`, ana).expect(200);

      expect(res.body).toEqual(task);
    });

    it('answers 404 for the task of another user', async () => {
      const task = await createTask(ana);

      const res = await call('get', `/tasks/${task.id}`, bia).expect(404);

      expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
      expect(res.body).toMatchObject(NOT_FOUND);
    });

    it('answers 400 for an id that is not a UUID', async () => {
      const res = await call('get', '/tasks/abc', ana).expect(400);

      expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
      expect(res.body.type).toBe('/problems/validation_error');
      expect(res.body.errors[0].path).toBe('id');
    });
  });

  describe('PATCH /tasks/:id', () => {
    it('answers 200 with the task, changing the given fields only', async () => {
      const task = await createTask(ana, { description: 'Keep me.' });

      const res = await call('patch', `/tasks/${task.id}`, ana)
        .send({ status: 'done', dueAt: '2026-02-01T09:00:00-03:00' })
        .expect(200);

      expect(res.body).toEqual({
        ...task,
        status: 'done',
        dueAt: '2026-02-01T12:00:00.000Z',
        updatedAt: expect.any(String),
      });
    });

    it('answers 404 for the task of another user, and changes nothing', async () => {
      const task = await createTask(ana);

      const res = await call('patch', `/tasks/${task.id}`, bia)
        .send({ status: 'done' })
        .expect(404);

      expect(res.body).toMatchObject(NOT_FOUND);
      await call('get', `/tasks/${task.id}`, ana).expect(200, task);
    });

    it.each([
      ['a null field', { description: null }],
      ['a body that changes nothing', {}],
    ])('answers 400 for %s', async (_case, body) => {
      const task = await createTask(ana);

      const res = await call('patch', `/tasks/${task.id}`, ana)
        .send(body)
        .expect(400);

      expect(res.body.type).toBe('/problems/validation_error');
    });
  });

  describe('DELETE /tasks/:id', () => {
    it('answers 204 with no body, and the task is gone', async () => {
      const task = await createTask(ana);

      const res = await call('delete', `/tasks/${task.id}`, ana).expect(204);

      expect(res.text).toBe('');
      await call('get', `/tasks/${task.id}`, ana).expect(404);
    });

    it('answers 404 for the task of another user, and keeps it', async () => {
      const task = await createTask(ana);

      const res = await call('delete', `/tasks/${task.id}`, bia).expect(404);

      expect(res.body).toMatchObject(NOT_FOUND);
      await call('get', `/tasks/${task.id}`, ana).expect(200);
    });
  });
});
