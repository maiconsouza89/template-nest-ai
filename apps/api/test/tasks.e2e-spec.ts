import type { NestNodeApplication } from '@nestjs/platform-node';
import request from 'supertest';
import { z } from 'zod';
import { AppModule } from '../src/app.module.js';
import { pageResponseSchema } from '../src/http/pagination.js';
import { OrganizationsRepository } from '../src/organizations/organizations.repository.js';
import type { OrganizationRole } from '../src/organizations/organizations.table.js';
import {
  type TaskResponse,
  taskCountsResponseSchema,
  taskResponseSchema,
} from '../src/tasks/tasks.mapper.js';
import { createTestApp, PROBLEM_JSON, signIn } from './create-test-app.js';
import { uploadPhoto } from './storage/images.js';

const NO_SUCH_ID = '0198c0de-0000-7000-8000-000000000000';
const TASK_NOT_FOUND = { type: '/problems/task_not_found', status: 404 };
const ASSIGNEE_NOT_MEMBER = {
  type: '/problems/assignee_not_member',
  title: 'Unprocessable Entity',
  status: 422,
  detail: 'The assignee is not a member of the organization.',
};
const ORGANIZATION_NOT_FOUND = {
  type: '/problems/organization_not_found',
  status: 404,
};

interface Caller {
  id: string;
  email: string;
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
      .set('Cookie', token);

  const account = async (options?: {
    verified?: boolean;
    name?: string;
  }): Promise<Caller> => {
    const email = `user${++emails}@example.com`;
    const { userId, cookie } = await signIn(app, email, options);
    return { id: userId, email, token: cookie };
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
    return res.body as TaskResponse;
  };

  // An account of the tests has no name, unless given one.
  const person = ({ id, email }: Caller, name: string | null = null) => ({
    id,
    email,
    name,
    photoUrl: null,
  });

  // Follows `nextCursor` to the end, and gives back the titles in order.
  const walk = async (query: string) => {
    const titles: string[] = [];
    let cursor: string | null = null;
    do {
      const path: string = cursor
        ? `?${query}&cursor=${encodeURIComponent(cursor)}`
        : `?${query}`;
      const { body } = await call('get', path, member).expect(200);
      pageResponseSchema(taskResponseSchema, z.string()).parse(body);
      titles.push(...body.items.map((task: TaskResponse) => task.title));
      cursor = body.nextCursor;
    } while (cursor);
    return titles;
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
    it('answers 401 without a session', async () => {
      const res = await request(app.getHttpServer())
        .get(`/api/v1/organizations/${organizationId}/tasks`)
        .expect(401);

      expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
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
        author: person(member),
        assignee: null,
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

      const page = await call(
        'get',
        '?status=done&sort=oldest&limit=1',
        member,
      ).expect(200);
      const rest = await call(
        'get',
        `?status=done&sort=oldest&limit=1&cursor=${page.body.nextCursor}`,
        member,
      ).expect(200);

      expect(page.body).toMatchObject({
        items: [{ id: first.id }],
        nextCursor: expect.any(String),
      });
      expect(rest.body).toMatchObject({
        items: [{ id: last.id }],
        nextCursor: null,
      });
      pageResponseSchema(taskResponseSchema, z.string()).parse(page.body);
    });

    it('lists the newest first by default', async () => {
      const first = await createTask(owner);
      const last = await createTask(member);

      const { body } = await call('get', '', member).expect(200);

      expect(body.items).toEqual([last, first]);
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
        .set('Cookie', member.token)
        .expect(204);

      await call('get', `/${task.id}`, owner).expect(200, task);
      const res = await call('get', `/${task.id}`, member).expect(404);
      expect(res.body).toMatchObject(ORGANIZATION_NOT_FOUND);
    });
  });

  describe('the assignee', () => {
    it('CA-01: answers 201 with the author and the assignee, a member, and no createdBy', async () => {
      const res = await call('post', '', owner)
        .send({ title: 'Escrever o relatório', assigneeId: member.id })
        .expect(201);

      expect(res.body).toMatchObject({
        author: person(owner),
        assignee: person(member),
      });
      expect(res.body).not.toHaveProperty('createdBy');
      taskResponseSchema.parse(res.body);
      await call('get', `/${res.body.id}`, member).expect(200, res.body);
    });

    it('CA-05 (005-conta-redesign): gives the name of the author and of the assignee, `null` for an account without one', async () => {
      const ana = await account({ name: 'Ana Souza' });
      await app
        .get(OrganizationsRepository)
        .addMember(organizationId, ana.id, 'owner');
      const task = await createTask(ana, { assigneeId: member.id });

      const res = await call('get', `/${task.id}`, owner).expect(200);

      expect(res.body).toMatchObject({
        author: person(ana, 'Ana Souza'),
        assignee: person(member, null),
      });
      taskResponseSchema.parse(res.body);
    });

    it('CA-02: answers 422 assignee_not_member for an account outside the organization, or none, and writes nothing', async () => {
      const task = await createTask(owner, { assigneeId: member.id });

      for (const assigneeId of [outsider.id, NO_SUCH_ID]) {
        const created = await call('post', '', owner)
          .send({ title: 'Escrever o relatório', assigneeId })
          .expect(422);
        const changed = await call('patch', `/${task.id}`, owner)
          .send({ assigneeId, status: 'done' })
          .expect(422);

        for (const res of [created, changed]) {
          expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
          expect(res.body).toMatchObject(ASSIGNEE_NOT_MEMBER);
        }
        expect(created.body.instance).toBe(
          `/api/v1/organizations/${organizationId}/tasks`,
        );
      }
      const { body } = await call('get', '', owner).expect(200);
      expect(body.items).toEqual([task]);
    });

    it('CA-03: answers 200 with no assignee when the change sends assigneeId null', async () => {
      const task = await createTask(owner, { assigneeId: member.id });

      const res = await call('patch', `/${task.id}`, owner)
        .send({ assigneeId: null })
        .expect(200);

      expect(res.body).toEqual({
        ...task,
        assignee: null,
        updatedAt: expect.any(String),
      });
    });

    it('keeps the assignee when the change leaves assigneeId out', async () => {
      const task = await createTask(owner, { assigneeId: member.id });

      const res = await call('patch', `/${task.id}`, owner)
        .send({ status: 'done' })
        .expect(200);

      expect(res.body.assignee).toEqual(person(member));
    });

    it('CA-24: gives the photo of the author and of the assignee', async () => {
      const photoUrl = await uploadPhoto(app, owner.token);
      const task = await createTask(owner, { assigneeId: owner.id });

      const res = await call('get', `/${task.id}`, member).expect(200);

      expect(photoUrl).toMatch(/\/photos\/[0-9a-f-]{36}\.webp$/);
      expect(res.body.author).toEqual({ ...person(owner), photoUrl });
      expect(res.body.assignee).toEqual({ ...person(owner), photoUrl });
      taskResponseSchema.parse(res.body);
    });

    it('CA-04: leaves the tasks of a member who leaves without an assignee, and keeps them as the author', async () => {
      const own = await createTask(member, { assigneeId: member.id });
      const other = await createTask(owner, { assigneeId: member.id });

      await request(app.getHttpServer())
        .delete(`/api/v1/organizations/${organizationId}/membership`)
        .set('Cookie', member.token)
        .expect(204);

      const ownNow = await call('get', `/${own.id}`, owner).expect(200);
      const otherNow = await call('get', `/${other.id}`, owner).expect(200);
      expect(ownNow.body).toMatchObject({
        assignee: null,
        author: person(member),
      });
      expect(otherNow.body).toMatchObject({
        assignee: null,
        author: person(owner),
      });
    });

    it('leaves the tasks of a removed member without an assignee', async () => {
      const task = await createTask(owner, { assigneeId: member.id });

      await request(app.getHttpServer())
        .delete(`/api/v1/organizations/${organizationId}/members/${member.id}`)
        .set('Cookie', owner.token)
        .expect(204);

      const res = await call('get', `/${task.id}`, owner).expect(200);
      expect(res.body.assignee).toBeNull();
    });

    it.each([
      ['POST', 'post', ''],
      ['PATCH', 'patch', '/task'],
    ] as const)(
      'answers 400 on %s for an assigneeId that is not a UUID',
      async (_method, method, path) => {
        const task = await createTask(owner);

        const res = await call(method, path.replace('task', task.id), owner)
          .send({ title: 'Escrever o relatório', assigneeId: 'abc' })
          .expect(400);

        expect(res.body.type).toBe('/problems/validation_error');
        expect(res.body.errors[0].path).toBe('assigneeId');
      },
    );
  });

  describe('search, sort and cursor', () => {
    it('CA-05: finds the tasks by a part of the title, whatever the case', async () => {
      for (const title of [
        'Escrever o Relatório',
        'Revisar relatório',
        'Pagar contas',
      ]) {
        await createTask(owner, { title });
      }

      const { body } = await call('get', '?q=relat', member).expect(200);

      expect(body.items.map((task: TaskResponse) => task.title)).toEqual([
        'Revisar relatório',
        'Escrever o Relatório',
      ]);
    });

    it('CA-06: walks the tasks by due date, nearest first and the ones without last, with no task twice nor missing', async () => {
      for (const [title, dueAt] of [
        ['Sem prazo 1', undefined],
        ['Prazo 10/01 A', '2027-01-10T02:59:00.000Z'],
        ['Prazo 05/01', '2027-01-05T02:59:00.000Z'],
        ['Sem prazo 2', undefined],
        ['Prazo 10/01 B', '2027-01-10T02:59:00.000Z'],
      ]) {
        await createTask(owner, { title, dueAt });
      }

      await expect(walk('sort=due&limit=2')).resolves.toEqual([
        'Prazo 05/01',
        'Prazo 10/01 A',
        'Prazo 10/01 B',
        'Sem prazo 1',
        'Sem prazo 2',
      ]);
    });

    it.each([
      ['newest', ['c', 'b', 'a']],
      ['oldest', ['a', 'b', 'c']],
    ])('walks the tasks by %s, one page at a time', async (sort, expected) => {
      for (const title of ['a', 'b', 'c']) {
        await createTask(owner, { title });
      }

      await expect(walk(`sort=${sort}&limit=1`)).resolves.toEqual(expected);
    });

    it.each([
      ['a q longer than 200 characters', `q=${'a'.repeat(201)}`, 'q'],
      ['an unknown sort', 'sort=title', 'sort'],
      ['a cursor that is not one', 'cursor=abc', 'cursor'],
      [
        'the cursor of a UUID, as before',
        'cursor=0198c0de-0000-7000-8000-000000000000',
        'cursor',
      ],
    ])('answers 400 for %s', async (_case, query, path) => {
      const res = await call('get', `?${query}`, member).expect(400);

      expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
      expect(res.body.type).toBe('/problems/validation_error');
      expect(res.body.errors[0].path).toBe(path);
    });

    it('answers 400 for the cursor of another sort', async () => {
      await createTask(owner);
      await createTask(owner);
      const { body } = await call('get', '?sort=due&limit=1', member).expect(
        200,
      );

      const res = await call(
        'get',
        `?sort=oldest&cursor=${body.nextCursor}`,
        member,
      ).expect(400);

      expect(res.body.type).toBe('/problems/validation_error');
      expect(res.body.errors[0].path).toBe('cursor');
    });

    it('treats an empty q as none', async () => {
      const task = await createTask(owner);

      const { body } = await call('get', '?q=%20%20', member).expect(200);

      expect(body.items).toEqual([task]);
    });
  });

  describe('GET /organizations/:organizationId/tasks/counts', () => {
    it('CA-07: answers 200 with the count of each status of the tasks the search finds, whatever the status', async () => {
      await createTask(owner, { title: 'Relatório A' });
      await createTask(owner, { title: 'Relatório B', status: 'done' });
      await createTask(owner, { title: 'Contas' });

      const res = await call(
        'get',
        '/counts?q=relat&status=doing',
        member,
      ).expect(200);

      expect(res.body).toEqual({ all: 2, todo: 1, doing: 0, done: 1 });
      taskCountsResponseSchema.parse(res.body);
    });

    it('answers 401 without a session, and 404 to someone who is not a member', async () => {
      await request(app.getHttpServer())
        .get(`/api/v1/organizations/${organizationId}/tasks/counts`)
        .expect(401);
      const res = await call('get', '/counts', outsider).expect(404);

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
        title: 'Escrever o relatório',
        status: 'todo',
      });
      expect(
        body.paths['/api/v1/organizations/{organizationId}/tasks/counts'].get
          .responses['200'].content['application/json'].schema,
      ).toEqual({ $ref: '#/components/schemas/TaskCountsResponse' });
    });
  });
});
