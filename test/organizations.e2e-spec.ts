import type { NestNodeApplication } from '@nestjs/platform-node';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import {
  memberResponseSchema,
  organizationResponseSchema,
} from '../src/organizations/organizations.mapper.js';
import { OrganizationsRepository } from '../src/organizations/organizations.repository.js';
import type { OrganizationRole } from '../src/organizations/organizations.table.js';
import { UsersService } from '../src/users/users.service.js';
import { createTestApp, PROBLEM_JSON, signIn } from './create-test-app.js';

const NO_SUCH_ID = '0198c0de-0000-7000-8000-000000000000';

interface Caller {
  id: string;
  email: string;
  token: string;
}

describe('Organizations (e2e)', () => {
  let app: NestNodeApplication;
  let emails = 0;
  // A fresh organization per test, with one member of each role.
  let organizationId: string;
  let owner: Caller;
  let admin: Caller;
  let member: Caller;

  const http = (
    method: 'get' | 'patch' | 'delete',
    path: string,
    { token }: Caller,
  ) =>
    request(app.getHttpServer())
      [method](`/api/v1/organizations${path}`)
      .auth(token, { type: 'bearer' });

  const account = async (options?: { verified: boolean }): Promise<Caller> => {
    const email = `user${++emails}@example.com`;
    const { userId, accessToken } = await signIn(app, email, options);
    return { id: userId, email, token: accessToken };
  };

  const join = async (
    role: OrganizationRole,
    options?: { verified: boolean },
  ): Promise<Caller> => {
    const caller = await account(options);
    await app
      .get(OrganizationsRepository)
      .addMember(organizationId, caller.id, role);
    return caller;
  };

  beforeAll(async () => {
    app = await createTestApp({ imports: [AppModule] });
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    ({ id: organizationId } = await app
      .get(OrganizationsRepository)
      .create('Acme'));
    owner = await join('owner');
    admin = await join('admin');
    member = await join('member');
  });

  describe('GET /organizations', () => {
    it('answers 200 with the organizations of the caller and their role, a page at a time', async () => {
      const { body: other } = await http('get', '', await account());
      expect(other).toEqual({ items: [], nextCursor: null });
      const second = await app.get(OrganizationsRepository).create('Second');
      await app
        .get(OrganizationsRepository)
        .addMember(second.id, member.id, 'admin');

      const page = await http('get', '?limit=1', member).expect(200);
      const rest = await http(
        'get',
        `?limit=1&cursor=${page.body.nextCursor}`,
        member,
      ).expect(200);

      expect(page.body).toEqual({
        items: [
          {
            id: organizationId,
            name: 'Acme',
            role: 'member',
            createdAt: expect.any(String),
            updatedAt: expect.any(String),
          },
        ],
        nextCursor: organizationId,
      });
      expect(rest.body).toEqual({
        items: [expect.objectContaining({ id: second.id, role: 'admin' })],
        nextCursor: null,
      });
    });

    it('answers 200 to an unverified user', async () => {
      await http('get', '', await account({ verified: false })).expect(200);
    });
  });

  describe('GET /organizations/:organizationId', () => {
    it('answers 200 to a member, as the OpenAPI document describes', async () => {
      const res = await http('get', `/${organizationId}`, member).expect(200);

      expect(res.body).toMatchObject({ id: organizationId, role: 'member' });
      organizationResponseSchema.parse(res.body);
    });

    it('answers the same 404 to someone who is not a member, and for an id that does not exist', async () => {
      const outsider = await account();

      const notMember = await http('get', `/${organizationId}`, outsider);
      const missing = await http('get', `/${NO_SUCH_ID}`, outsider);

      for (const res of [notMember, missing]) {
        expect(res.status).toBe(404);
        expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
        expect(res.body.type).toBe('/problems/organization_not_found');
      }
    });

    it('answers 404 to an admin of the system who is not a member', async () => {
      const systemAdmin = await account();
      await app.get(UsersService).promoteToAdmin(systemAdmin.email);

      const res = await http('get', `/${organizationId}`, systemAdmin).expect(
        404,
      );

      expect(res.body.type).toBe('/problems/organization_not_found');
    });

    it('answers 400 for an id that is not a UUID', async () => {
      const res = await http('get', '/abc', member).expect(400);

      expect(res.body.type).toBe('/problems/validation_error');
    });
  });

  describe('PATCH /organizations/:organizationId', () => {
    const rename = (caller: Caller, name: unknown) =>
      http('patch', `/${organizationId}`, caller).send({ name });

    it('answers 200 to an admin, with the trimmed name', async () => {
      const res = await rename(admin, '  Acme Inc.  ').expect(200);

      expect(res.body).toMatchObject({ name: 'Acme Inc.', role: 'admin' });
    });

    it('answers 403 to a member', async () => {
      const res = await rename(member, 'Mine').expect(403);

      expect(res.body.type).toBe('/problems/forbidden');
    });

    it('answers 403 to an owner whose email is not verified', async () => {
      const unverified = await join('owner', { verified: false });

      const res = await rename(unverified, 'Mine').expect(403);

      expect(res.body.type).toBe('/problems/email_unverified');
    });

    it('answers 400 for a blank name', async () => {
      const res = await rename(owner, '   ').expect(400);

      expect(res.body.errors[0].path).toBe('name');
    });
  });

  describe('GET /organizations/:organizationId/members', () => {
    it('answers 200 to a member, a page at a time', async () => {
      const page = await http(
        'get',
        `/${organizationId}/members?limit=2`,
        member,
      ).expect(200);
      const rest = await http(
        'get',
        `/${organizationId}/members?limit=2&cursor=${page.body.nextCursor}`,
        member,
      ).expect(200);

      expect(page.body.items[0]).toEqual({
        userId: owner.id,
        email: owner.email,
        role: 'owner',
        joinedAt: expect.any(String),
      });
      expect([...page.body.items, ...rest.body.items]).toMatchObject([
        { userId: owner.id, role: 'owner' },
        { userId: admin.id, role: 'admin' },
        { userId: member.id, role: 'member' },
      ]);
      expect(rest.body.nextCursor).toBeNull();
      memberResponseSchema.array().parse(page.body.items);
    });

    it('answers 404 to someone who is not a member', async () => {
      const res = await http(
        'get',
        `/${organizationId}/members`,
        await account(),
      ).expect(404);

      expect(res.body.type).toBe('/problems/organization_not_found');
    });
  });

  describe('PATCH /organizations/:organizationId/members/:userId', () => {
    const changeRole = (caller: Caller, userId: string, role: string) =>
      http('patch', `/${organizationId}/members/${userId}`, caller).send({
        role,
      });

    it('answers 200 to an owner, with the member in their new role', async () => {
      const res = await changeRole(owner, member.id, 'owner').expect(200);

      expect(res.body).toEqual({
        userId: member.id,
        email: expect.any(String),
        role: 'owner',
        joinedAt: expect.any(String),
      });
    });

    it('answers 403 to an admin', async () => {
      const res = await changeRole(admin, member.id, 'admin').expect(403);

      expect(res.body.type).toBe('/problems/forbidden');
    });

    it('answers 404 for a user who is not a member', async () => {
      const res = await changeRole(owner, NO_SUCH_ID, 'admin').expect(404);

      expect(res.body.type).toBe('/problems/member_not_found');
    });

    it('answers 409 when the last owner demotes themselves', async () => {
      const res = await changeRole(owner, owner.id, 'admin').expect(409);

      expect(res.body.type).toBe('/problems/last_owner');
    });

    it('lets an owner step down while another owner stays', async () => {
      await changeRole(owner, admin.id, 'owner').expect(200);

      await changeRole(owner, owner.id, 'member').expect(200);
    });

    it('answers 400 for a role that does not exist', async () => {
      const res = await changeRole(owner, member.id, 'boss').expect(400);

      expect(res.body.errors[0].path).toBe('role');
    });
  });

  describe('DELETE /organizations/:organizationId/members/:userId', () => {
    const remove = (caller: Caller, userId: string) =>
      http('delete', `/${organizationId}/members/${userId}`, caller);

    it('answers 204 to an owner removing an admin, who loses access', async () => {
      await remove(owner, admin.id).expect(204, '');

      await http('get', `/${organizationId}`, admin).expect(404);
    });

    it('answers 204 to an admin removing a member', async () => {
      await remove(admin, member.id).expect(204);
    });

    it('answers 403 to an admin removing another admin', async () => {
      const other = await join('admin');

      const res = await remove(admin, other.id).expect(403);

      expect(res.body.type).toBe('/problems/forbidden');
    });

    it('answers 404 for a user who is not a member', async () => {
      const res = await remove(owner, NO_SUCH_ID).expect(404);

      expect(res.body.type).toBe('/problems/member_not_found');
    });

    it('answers 409 when the last owner is removed', async () => {
      const res = await remove(owner, owner.id).expect(409);

      expect(res.body.type).toBe('/problems/last_owner');
    });
  });

  describe('DELETE /organizations/:organizationId/membership', () => {
    const leave = (caller: Caller) =>
      http('delete', `/${organizationId}/membership`, caller);

    it('answers 204 to a member, even unverified, who then loses access', async () => {
      const unverified = await join('member', { verified: false });

      await leave(unverified).expect(204, '');

      await http('get', `/${organizationId}`, unverified).expect(404);
    });

    it('answers 409 to the last owner', async () => {
      const res = await leave(owner).expect(409);

      expect(res.body.type).toBe('/problems/last_owner');
    });

    it('answers 404 to someone who is not a member', async () => {
      const res = await leave(await account()).expect(404);

      expect(res.body.type).toBe('/problems/organization_not_found');
    });
  });

  describe('OpenAPI', () => {
    it('documents the success responses, with their schema and example', async () => {
      const { body } = await request(app.getHttpServer())
        .get('/docs-json')
        .expect(200);
      const routes = body.paths['/api/v1/organizations/{organizationId}'];
      const members =
        body.paths['/api/v1/organizations/{organizationId}/members'];
      const membership =
        body.paths['/api/v1/organizations/{organizationId}/membership'];

      expect(
        routes.get.responses['200'].content['application/json'].schema,
      ).toEqual({ $ref: '#/components/schemas/OrganizationResponse' });
      expect(
        members.get.responses['200'].content['application/json'].schema
          .properties.items.items,
      ).toEqual({ $ref: '#/components/schemas/MemberResponse' });
      expect(
        body.components.schemas.OrganizationResponse.example,
      ).toMatchObject({ name: 'Acme', role: 'owner' });
      expect(membership.delete.responses).toHaveProperty('204');
    });
  });
});
