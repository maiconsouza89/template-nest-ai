import type { NestNodeApplication } from '@nestjs/platform-node';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { pageResponseSchema } from '../src/http/pagination.js';
import { OrganizationsRepository } from '../src/organizations/organizations.repository.js';
import type { OrganizationRole } from '../src/organizations/organizations.table.js';
import { taskResponseSchema } from '../src/tasks/tasks.mapper.js';
import { createTestApp, PROBLEM_JSON, signIn } from './create-test-app.js';

const NO_SUCH_ID = '0198c0de-0000-7000-8000-000000000000';
const TASK_NOT_FOUND = { type: '/problems/task_not_found', status: 404 };
const ORGANIZATION_NOT_FOUND = {
  type: '/problems/organization_not_found',
  status: 404,
};

interface Caller {
  id: string;
  token: string;
}

describe('Tasks (e2e)', () => {
  let app: NestNodeApplication;
  let emails = 0;
  // A fresh organization per test, with an owner and a member, and an outsider
  // who is a member of another organization only.
  let organizationId: string;
  let otherOrganizationId: string;
  let owner: Caller;
  let member: Caller;
  let outsider: Caller;

  // Paths are relative to the organization's tasks.
  const call = (
    method: 'get' | 'post' | 'patch' | 'delete',
    path: string,
    { token }: Caller,
    organization = organizationId,
  ) =>
    request(app.getHttpServer())
      [method](`/api/v1/organizations/${organization}/tasks${path}`)
      .auth(token, { type: 'bearer' });

  const account = async (options?: { verified: boolean }): Promise<Caller> => {
    const { userId, accessToken } = await signIn(
      app,
      `user${++emails}@example.com`,
      options,
    );
    return { id: userId, token: accessToken };
  };

  const join = async (
    organization: string,
    role: OrganizationRole,
    options?: { verified: boolean },
  ): Promise<Caller> => {
    const caller = await account(options);
    await app
      .get(OrganizationsRepository)
      .addMember(organization, caller.id, role);
    return caller;
  };

  let titles = 0;
  // A new title each time: titles are unique per organization.
  const createTask = async (
    caller: Caller,
    body: object = {},
    organization = organizationId,
  ) => {
    const res = await call('post', '', caller, organization)
      .send({ title: `Task ${++titles}`, ...body })
      .expect(201);
    return res.body as { id: string; title: string };
  };

  beforeAll(async () => {
    app = await createTestApp({ imports: [AppModule] });
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    const organizations = app.get(OrganizationsRepository);
    ({ id: organizationId } = await organizations.create('Acme'));
    ({ id: otherOrganizationId } = await organizations.create('Globex'));
    owner = await join(organizationId, 'owner');
    member = await join(organizationId, 'member');
    outsider = await join(otherOrganizationId, 'owner');
  });

  describe('access', () => {
    it('answers 401 without a token', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/v1/organizations/${organizationId}/tasks`)
        .expect(401);

      expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
      expect(res.headers['www-authenticate']).toMatch(/^Bearer/);
    });

    it('answers 403 email_unverified before the email is verified', async () => {
      const unverified = await join(organizationId, 'member', {
        verified: false,
      });

      const res = await call('get', '', unverified).expect(403);

      expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
      expect(res.body.type).toBe('/problems/email_unverified');
    });

    it('answers the same 404 to someone who is not a member and for an organization that does not exist', async () => {
      const notMember = await call('get', '', outsider).expect(404);
      const missing = await call('get', '', owner, NO_SUCH_ID).expect(404);

      expect(notMember.headers['content-type']).toMatch(PROBLEM_JSON);
      expect(notMember.body).toMatchObject(ORGANIZATION_NOT_FOUND);
      expect(missing.body).toMatchObject(ORGANIZATION_NOT_FOUND);
    });

    it('answers 404 to someone who is not a member, whatever the route, and writes nothing', async () => {
      const task = await createTask(owner);

      await call('post', '', outsider).send({ title: 'Mine' }).expect(404);
      await call('get', `/${task.id}`, outsider).expect(404);
      await call('patch', `/${task.id}`, outsider)
        .send({ status: 'done' })
        .expect(404);
      await call('delete', `/${task.id}`, outsider).expect(404);

      const { body } = await call('get', '', owner).expect(200);
      expect(body.items).toEqual([task]);
    });

    it('answers 400 for an organization id that is not a UUID', async () => {
      const res = await call('get', '', owner, 'abc').expect(400);

      expect(res.body.type).toBe('/problems/validation_error');
      expect(res.body.errors[0].path).toBe('organizationId');
    });
  });

  describe('POST /organizations/:organizationId/tasks', () => {
    it('answers 201 with the task, todo by default, the title trimmed and the caller as its author', async () => {
      const res = await call('post', '', member)
        .send({ title: '  Write the report ' })
        .expect(201);

      expect(res.body).toEqual({
        id: expect.any(String),
        title: 'Write the report',
        description: null,
        status: 'todo',
        dueAt: null,
        createdBy: member.id,
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      });
      taskResponseSchema.parse(res.body);
    });

    it('answers 409 when the organization already has a task with the title', async () => {
      const { title } = await createTask(owner);

      const res = await call('post', '', member).send({ title }).expect(409);

      expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
      expect(res.body.type).toBe('/problems/task_title_taken');
    });

    it('answers 400 for an invalid body, naming each field', async () => {
      const res = await call('post', '', member)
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

  describe('GET /organizations/:organizationId/tasks', () => {
    it('answers 200 with the tasks of the organization, whoever created them, a page at a time', async () => {
      const first = await createTask(owner, { status: 'done' });
      await createTask(member);
      const last = await createTask(member, { status: 'done' });
      await createTask(outsider, { status: 'done' }, otherOrganizationId);

      const page = await call('get', '?status=done&limit=1', member).expect(
        200,
      );
      const rest = await call(
        'get',
        `?status=done&limit=1&cursor=${page.body.nextCursor}`,
        member,
      ).expect(200);

      expect(page.body).toMatchObject({
        items: [{ id: first.id }],
        nextCursor: first.id,
      });
      expect(rest.body).toMatchObject({
        items: [{ id: last.id }],
        nextCursor: null,
      });
      pageResponseSchema(taskResponseSchema).parse(page.body);
    });
  });

  describe('GET /organizations/:organizationId/tasks/:id', () => {
    it('answers 200 with a task another member created', async () => {
      const task = await createTask(owner);

      const res = await call('get', `/${task.id}`, member).expect(200);

      expect(res.body).toEqual(task);
    });

    it('answers 404 for a task of another organization', async () => {
      const task = await createTask(outsider, {}, otherOrganizationId);

      const res = await call('get', `/${task.id}`, owner).expect(404);

      expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
      expect(res.body).toMatchObject(TASK_NOT_FOUND);
    });

    it('answers 400 for an id that is not a UUID', async () => {
      const res = await call('get', '/abc', owner).expect(400);

      expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
      expect(res.body.type).toBe('/problems/validation_error');
      expect(res.body.errors[0].path).toBe('id');
    });
  });

  describe('PATCH /organizations/:organizationId/tasks/:id', () => {
    it('answers 200 to any member, changing the given fields only', async () => {
      const task = await createTask(owner, { description: 'Keep me.' });

      const res = await call('patch', `/${task.id}`, member)
        .send({ status: 'done', dueAt: '2026-02-01T09:00:00-03:00' })
        .expect(200);

      expect(res.body).toEqual({
        ...task,
        status: 'done',
        dueAt: '2026-02-01T12:00:00.000Z',
        updatedAt: expect.any(String),
      });
      taskResponseSchema.parse(res.body);
    });

    it('answers 404 for a task of another organization, and changes nothing', async () => {
      const task = await createTask(outsider, {}, otherOrganizationId);

      const res = await call('patch', `/${task.id}`, owner)
        .send({ status: 'done' })
        .expect(404);

      expect(res.body).toMatchObject(TASK_NOT_FOUND);
      await call('get', `/${task.id}`, outsider, otherOrganizationId).expect(
        200,
        task,
      );
    });

    it.each([
      ['a null field', { description: null }],
      ['a body that changes nothing', {}],
    ])('answers 400 for %s', async (_case, body) => {
      const task = await createTask(owner);

      const res = await call('patch', `/${task.id}`, owner)
        .send(body)
        .expect(400);

      expect(res.body.type).toBe('/problems/validation_error');
    });
  });

  describe('DELETE /organizations/:organizationId/tasks/:id', () => {
    it('answers 204 to any member, with no body, and the task is gone', async () => {
      const task = await createTask(owner);

      const res = await call('delete', `/${task.id}`, member).expect(204);

      expect(res.text).toBe('');
      await call('get', `/${task.id}`, owner).expect(404);
    });

    it('answers 404 for a task of another organization, and keeps it', async () => {
      const task = await createTask(outsider, {}, otherOrganizationId);

      const res = await call('delete', `/${task.id}`, owner).expect(404);

      expect(res.body).toMatchObject(TASK_NOT_FOUND);
      await call('get', `/${task.id}`, outsider, otherOrganizationId).expect(
        200,
      );
    });
  });

  describe('when a member leaves', () => {
    it('keeps their tasks in the organization, and they no longer reach them', async () => {
      const task = await createTask(member);

      await request(app.getHttpServer())
        .delete(`/api/v1/organizations/${organizationId}/membership`)
        .auth(member.token, { type: 'bearer' })
        .expect(204);

      await call('get', `/${task.id}`, owner).expect(200, task);
      const res = await call('get', `/${task.id}`, member).expect(404);
      expect(res.body).toMatchObject(ORGANIZATION_NOT_FOUND);
    });
  });

  describe('OpenAPI', () => {
    it('documents the success responses, with their schema and example', async () => {
      const { body } = await request(app.getHttpServer())
        .get('/docs-json')
        .expect(200);
      const tasks = body.paths['/api/v1/organizations/{organizationId}/tasks'];

      expect(
        tasks.post.responses['201'].content['application/json'].schema,
      ).toEqual({ $ref: '#/components/schemas/TaskResponse' });
      expect(
        tasks.get.responses['200'].content['application/json'].schema.properties
          .items.items,
      ).toEqual({ $ref: '#/components/schemas/TaskResponse' });
      expect(body.components.schemas.TaskResponse.example).toMatchObject({
        title: 'Write the release notes',
        status: 'doing',
      });
    });
  });
});
