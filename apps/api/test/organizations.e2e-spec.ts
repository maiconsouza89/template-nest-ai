import { MailError } from '@nestjs/mail';
import type { NestNodeApplication } from '@nestjs/platform-node';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import {
  invitationPreviewResponseSchema,
  invitationResponseSchema,
  type MemberResponse,
  memberResponseSchema,
  organizationResponseSchema,
} from '../src/organizations/organizations.mapper.js';
import { OrganizationsRepository } from '../src/organizations/organizations.repository.js';
import {
  organizationInvitations,
  organizationMembers,
  type OrganizationRole,
  organizations,
} from '../src/organizations/organizations.table.js';
import { tasks } from '../src/tasks/tasks.table.js';
import { userResponseSchema } from '../src/users/users.mapper.js';
import { UsersService } from '../src/users/users.service.js';
import {
  createTestApp,
  mailbox,
  PROBLEM_JSON,
  sessionCookie,
  signIn,
} from './create-test-app.js';
import { uploadPhoto } from './storage/images.js';
import { testDatabase } from './database/postgres-database.js';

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
    method: 'get' | 'post' | 'patch' | 'delete',
    path: string,
    { token }: Caller,
  ) =>
    request(app.getHttpServer())
      [method](`/api/v1/organizations${path}`)
      .set('Cookie', token);

  const account = async (options?: { verified: boolean }): Promise<Caller> => {
    const email = `user${++emails}@example.com`;
    const { userId, cookie } = await signIn(app, email, options);
    return { id: userId, email, token: cookie };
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

  // The role of each member, by id.
  const rolesOf = async (caller: Caller) => {
    const res = await http(
      'get',
      `/${organizationId}/members?limit=100`,
      caller,
    ).expect(200);
    return Object.fromEntries(
      res.body.items.map((item: { userId: string; role: string }) => [
        item.userId,
        item.role,
      ]),
    );
  };
  // Permanent, so the mailer does not try again.
  const failNextMail = () =>
    mailbox(app).failNext(
      new MailError('Mailbox unavailable', { permanent: true, code: 550 }),
    );

  beforeAll(async () => {
    app = await createTestApp({ imports: [AppModule] });
  });

  afterAll(async () => {
    await app.close();
  });

  beforeEach(async () => {
    mailbox(app).clear();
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
            logoUrl: null,
            role: 'member',
            memberCount: 3,
            ownerCount: 1,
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

  describe('POST /organizations', () => {
    const create = (caller: Caller, name: unknown) =>
      http('post', '', caller).send({ name });
    const countOrganizations = () => testDatabase(app).$count(organizations);
    const organizationsOf = async (caller: Caller) =>
      (await http('get', '', caller).expect(200)).body.items;

    it('CA-01: answers 201 with the organization, its name trimmed, and the caller as its owner', async () => {
      const ana = await account();

      const res = await create(ana, '  Globex  ').expect(201);

      expect(res.body).toEqual({
        id: expect.any(String),
        name: 'Globex',
        logoUrl: null,
        role: 'owner',
        memberCount: 1,
        ownerCount: 1,
        createdAt: expect.any(String),
        updatedAt: expect.any(String),
      });
      organizationResponseSchema.parse(res.body);
      await expect(organizationsOf(ana)).resolves.toEqual([
        expect.objectContaining({ id: res.body.id, role: 'owner' }),
      ]);
    });

    it('CA-02: answers 201 to someone who left their only organization, now the owner of the new one', async () => {
      const bia = await account();
      await http('post', `/${organizationId}/invitations`, owner)
        .send({ email: bia.email, role: 'member' })
        .expect(201);
      const token = mailbox(app)
        .assertSent({ to: bia.email })
        .link('/accept-invitation')
        .searchParams.get('token')!;
      await http('post', '/invitations/accept', bia)
        .send({ token })
        .expect(200);
      await http('delete', `/${organizationId}/membership`, bia).expect(204);
      await expect(organizationsOf(bia)).resolves.toEqual([]);

      const res = await create(bia, 'Initech').expect(201);

      expect(res.body).toMatchObject({ name: 'Initech', role: 'owner' });
      await expect(organizationsOf(bia)).resolves.toEqual([
        expect.objectContaining({
          id: res.body.id,
          name: 'Initech',
          role: 'owner',
        }),
      ]);
    });

    it('CA-03: answers 400 for a blank name, and saves no organization', async () => {
      const before = await countOrganizations();

      const res = await create(await account(), '   ').expect(400);

      expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
      expect(res.body.type).toBe('/problems/validation_error');
      expect(res.body.errors).toEqual([
        expect.objectContaining({ path: 'name' }),
      ]);
      await expect(countOrganizations()).resolves.toBe(before);
    });

    it('answers 400 for a name over 100 characters', async () => {
      const res = await create(await account(), 'a'.repeat(101)).expect(400);

      expect(res.body.errors[0].path).toBe('name');
    });

    it('CA-04: answers 403 to a user whose email is not verified, and saves no organization', async () => {
      const before = await countOrganizations();

      const res = await create(
        await account({ verified: false }),
        'Globex',
      ).expect(403);

      expect(res.body.type).toBe('/problems/email_unverified');
      await expect(countOrganizations()).resolves.toBe(before);
    });

    it('answers 401 without a session', async () => {
      await request(app.getHttpServer())
        .post('/api/v1/organizations')
        .send({ name: 'Globex' })
        .expect(401);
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
        name: null,
        photoUrl: null,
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
        name: null,
        photoUrl: null,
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

  describe('invitations', () => {
    const DAY_MS = 24 * 60 * 60 * 1000;
    const ACCEPT_PAGE = '/accept-invitation';

    const invite = (caller: Caller, email: string, role = 'member') =>
      http('post', `/${organizationId}/invitations`, caller).send({
        email,
        role,
      });
    // The token of the link in the latest mail sent to the address.
    const mailedToken = (email: string): string =>
      mailbox(app)
        .assertSent({ to: email })
        .link(ACCEPT_PAGE)
        .searchParams.get('token')!;
    const accept = (caller: Caller, token: string) =>
      http('post', '/invitations/accept', caller).send({ token });
    // Every invitation saved so far: the ones of earlier tests do not matter.
    const expireAll = () =>
      testDatabase(app)
        .update(organizationInvitations)
        .set({ expiresAt: new Date(Date.now() - 1000) });
    const invited = async (
      role = 'member',
      options?: { verified: boolean },
    ): Promise<{ invitee: Caller; token: string; id: string }> => {
      const invitee = await account(options);
      const res = await invite(owner, invitee.email, role).expect(201);
      return { invitee, token: mailedToken(invitee.email), id: res.body.id };
    };

    describe('POST /organizations/:organizationId/invitations', () => {
      it('answers 201 to an owner, without the token, and mails the link', async () => {
        const before = Date.now();

        const res = await invite(owner, 'New@Example.com', 'admin').expect(201);

        expect(res.body).toEqual({
          id: expect.any(String),
          email: 'new@example.com',
          role: 'admin',
          invitedBy: {
            id: owner.id,
            email: owner.email,
            name: null,
            photoUrl: null,
          },
          expiresAt: expect.any(String),
        });
        invitationResponseSchema.parse(res.body);
        const ttl = Date.parse(res.body.expiresAt) - before;
        expect(ttl).toBeGreaterThanOrEqual(7 * DAY_MS);
        expect(ttl).toBeLessThan(7 * DAY_MS + 60_000);
        const mail = mailbox(app).assertSent({ to: 'new@example.com' });
        const link = mail.link(ACCEPT_PAGE);
        expect(mail.subject).toBe('Convite para Acme');
        expect(mail.text).toContain('como administrador');
        expect(link.origin + link.pathname).toBe(
          'https://app.example.com/accept-invitation',
        );
      });

      it('answers 201 to an admin inviting a member', async () => {
        await invite(admin, 'new@example.com', 'member').expect(201);
      });

      it.each([
        ['an admin inviting an admin', () => admin, 'admin'],
        ['a member', () => member, 'member'],
      ])('answers 403 to %s', async (_, caller, role) => {
        const res = await invite(caller(), 'new@example.com', role).expect(403);

        expect(res.body.type).toBe('/problems/forbidden');
        mailbox(app).assertNotSent({ to: 'new@example.com' });
      });

      it('answers 400 to an owner inviting an owner', async () => {
        const res = await invite(owner, 'new@example.com', 'owner').expect(400);

        expect(res.body.errors[0].path).toBe('role');
      });

      it('answers 403 to an owner whose email is not verified', async () => {
        const unverified = await join('owner', { verified: false });

        const res = await invite(unverified, 'new@example.com').expect(403);

        expect(res.body.type).toBe('/problems/email_unverified');
      });

      it('answers 409 for the email of a member', async () => {
        const res = await invite(owner, member.email.toUpperCase()).expect(409);

        expect(res.body.type).toBe('/problems/already_member');
      });

      it('replaces the pending invitation: the old link stops working and the new role holds', async () => {
        const { invitee, token: old } = await invited('admin');
        await invite(owner, invitee.email, 'member').expect(201);
        const token = mailedToken(invitee.email);

        const stale = await accept(invitee, old).expect(422);
        const res = await accept(invitee, token).expect(200);

        expect(stale.body.type).toBe('/problems/invalid_invitation_token');
        expect(res.body).toMatchObject({ id: organizationId, role: 'member' });
      });

      it('answers 503 and keeps no invitation when the email cannot be sent', async () => {
        failNextMail();

        const res = await invite(owner, 'new@example.com').expect(503);

        expect(res.body.type).toBe('/problems/email_delivery_failed');
        const list = await http('get', `/${organizationId}/invitations`, owner);
        expect(list.body.items).toEqual([]);
      });
    });

    describe('GET /organizations/:organizationId/invitations', () => {
      it('answers 200 to an admin with the pending invitations, a page at a time, without the expired ones', async () => {
        await invited();
        await expireAll();
        const first = await invited();
        const second = await invited('admin');

        const page = await http(
          'get',
          `/${organizationId}/invitations?limit=1`,
          admin,
        ).expect(200);
        const rest = await http(
          'get',
          `/${organizationId}/invitations?limit=1&cursor=${page.body.nextCursor}`,
          admin,
        ).expect(200);

        expect(page.body).toEqual({
          items: [
            {
              id: first.id,
              email: first.invitee.email,
              role: 'member',
              invitedBy: {
                id: owner.id,
                email: owner.email,
                name: null,
                photoUrl: null,
              },
              expiresAt: expect.any(String),
            },
          ],
          nextCursor: first.id,
        });
        expect(rest.body).toEqual({
          items: [expect.objectContaining({ id: second.id, role: 'admin' })],
          nextCursor: null,
        });
      });

      it('answers 403 to a member', async () => {
        const res = await http(
          'get',
          `/${organizationId}/invitations`,
          member,
        ).expect(403);

        expect(res.body.type).toBe('/problems/forbidden');
      });
    });

    describe('DELETE /organizations/:organizationId/invitations/:invitationId', () => {
      const cancel = (caller: Caller, id: string) =>
        http('delete', `/${organizationId}/invitations/${id}`, caller);

      it('answers 204 to an admin, and the link stops working', async () => {
        const { invitee, token, id } = await invited();

        await cancel(admin, id).expect(204, '');

        await accept(invitee, token).expect(422);
      });

      it('answers 403 to a member', async () => {
        const { id } = await invited();

        const res = await cancel(member, id).expect(403);

        expect(res.body.type).toBe('/problems/forbidden');
      });

      it('answers 404 for an id that is not an invitation of the organization', async () => {
        const res = await cancel(owner, NO_SUCH_ID).expect(404);

        expect(res.body.type).toBe('/problems/invitation_not_found');
      });
    });

    describe('the invitations a member sent', () => {
      // An invitation from `inviter`, and its token.
      const sentBy = async (inviter: Caller, role = 'member') => {
        const invitee = await account();
        await invite(inviter, invitee.email, role).expect(201);
        return { invitee, token: mailedToken(invitee.email) };
      };

      it('stop working when the member is removed', async () => {
        const { invitee, token } = await sentBy(admin);

        await http(
          'delete',
          `/${organizationId}/members/${admin.id}`,
          owner,
        ).expect(204);

        await accept(invitee, token).expect(422);
      });

      it('stop working when the member leaves', async () => {
        const { invitee, token } = await sentBy(admin);

        await http('delete', `/${organizationId}/membership`, admin).expect(
          204,
        );

        await accept(invitee, token).expect(422);
      });

      it('keep only the roles the new role invites as, when the member is demoted', async () => {
        const asAdmin = await sentBy(owner, 'admin');
        const asMember = await sentBy(owner, 'member');
        // Another owner, so the owner may step down.
        await http('patch', `/${organizationId}/members/${admin.id}`, owner)
          .send({ role: 'owner' })
          .expect(200);

        await http('patch', `/${organizationId}/members/${owner.id}`, admin)
          .send({ role: 'admin' })
          .expect(200);

        await accept(asAdmin.invitee, asAdmin.token).expect(422);
        await accept(asMember.invitee, asMember.token).expect(200);
      });
    });

    describe('POST /organizations/invitations/preview', () => {
      // Anonymous: the page of the link calls it before anyone signs in.
      const preview = (token: string) =>
        request(app.getHttpServer())
          .post('/api/v1/organizations/invitations/preview')
          .send({ token });

      it('answers 200 with the organization, the email, the role and the expiry, and the invitation stays pending', async () => {
        const { invitee, token } = await invited('admin');

        const res = await preview(token).expect(200);

        expect(res.body).toEqual({
          organizationName: 'Acme',
          email: invitee.email,
          role: 'admin',
          expiresAt: expect.any(String),
        });
        invitationPreviewResponseSchema.parse(res.body);
        await preview(token).expect(200);
        await accept(invitee, token).expect(200);
      });

      it('answers the same 422 for an unknown, expired, cancelled, replaced or used token', async () => {
        const used = await invited();
        await accept(used.invitee, used.token).expect(200);
        const cancelled = await invited();
        await http(
          'delete',
          `/${organizationId}/invitations/${cancelled.id}`,
          owner,
        ).expect(204);
        const replaced = await invited();
        await invite(owner, replaced.invitee.email).expect(201);
        const expired = await invited();
        await expireAll();

        for (const token of [
          'not-a-token',
          used.token,
          cancelled.token,
          replaced.token,
          expired.token,
        ]) {
          const res = await preview(token).expect(422);
          expect(res.body.type).toBe('/problems/invalid_invitation_token');
        }
      });
    });

    describe('POST /organizations/invitations/accept', () => {
      it('answers 200 with the organization and the role, spends the invitation and verifies the email', async () => {
        const { invitee, token } = await invited('admin', { verified: false });

        const res = await accept(invitee, token).expect(200);

        expect(res.body).toEqual({
          id: organizationId,
          name: 'Acme',
          logoUrl: null,
          role: 'admin',
          memberCount: 4,
          ownerCount: 1,
          createdAt: expect.any(String),
          updatedAt: expect.any(String),
        });
        organizationResponseSchema.parse(res.body);
        const me = await request(app.getHttpServer())
          .get('/api/v1/users/me')
          .set('Cookie', invitee.token);
        expect(me.body.emailVerified).toBe(true);
        const again = await accept(invitee, token).expect(422);
        expect(again.body.type).toBe('/problems/invalid_invitation_token');
      });

      it('answers 403 to an account with another email, and the invitation stays', async () => {
        const { invitee, token } = await invited();

        const res = await accept(member, token).expect(403);

        expect(res.body.type).toBe('/problems/invitation_email_mismatch');
        await accept(invitee, token).expect(200);
      });

      it('answers 200 to a member already, whose role does not change, and spends the invitation', async () => {
        const { invitee, token } = await invited('admin');
        await app
          .get(OrganizationsRepository)
          .addMember(organizationId, invitee.id, 'member');

        const res = await accept(invitee, token).expect(200);

        expect(res.body.role).toBe('member');
        await accept(invitee, token).expect(422);
      });

      it('answers the same 422 for an unknown token and an expired one', async () => {
        const { invitee, token } = await invited();
        await expireAll();

        const expired = await accept(invitee, token).expect(422);
        const unknown = await accept(invitee, 'not-a-token').expect(422);

        for (const res of [expired, unknown]) {
          expect(res.body.type).toBe('/problems/invalid_invitation_token');
        }
      });
    });

    describe('POST /auth/register with an invitation', () => {
      const PASSWORD = 'correct horse battery';
      let newcomers = 0;
      // An address with no account, invited by the owner.
      const invitedNewcomer = async (role = 'member') => {
        const email = `newcomer${++newcomers}@example.com`;
        const res = await invite(owner, email, role).expect(201);
        return { email, token: mailedToken(email), id: res.body.id };
      };
      const register = (email: string, invitationToken: string) =>
        request(app.getHttpServer())
          .post('/api/v1/auth/register')
          .send({ name: 'Eva', email, password: PASSWORD, invitationToken });
      const accountOf = (email: string) =>
        app.get(UsersService).findCredentialsByEmail(email);
      const organizationsOf = async (user: { id: string; email: string }) => {
        const token = await sessionCookie(app, user.id);
        const res = await http('get', '', { ...user, token }).expect(200);
        return res.body.items;
      };

      it('answers 201 with the account, verified, a member with the role of the invitation and no organization of its own, and mails no link to verify', async () => {
        const { email, token } = await invitedNewcomer('admin');

        const res = await register(email.toUpperCase(), token).expect(201);

        expect(res.body).toMatchObject({
          email,
          name: 'Eva',
          emailVerified: true,
        });
        userResponseSchema.parse(res.body);
        await expect(organizationsOf(res.body)).resolves.toEqual([
          expect.objectContaining({ id: organizationId, role: 'admin' }),
        ]);
        mailbox(app).assertNotSent({
          to: email,
          subject: 'Confirme o seu email',
        });
        await register(email, token).expect(422);
      });

      it('signs in with the password sent', async () => {
        const { email, token } = await invitedNewcomer();
        await register(email, token).expect(201);

        await request(app.getHttpServer())
          .post('/api/v1/auth/login')
          .send({ email, password: PASSWORD })
          .expect(200);
      });

      it('answers 422 for a token no longer valid, and creates no account', async () => {
        const cancelled = await invitedNewcomer();
        await http(
          'delete',
          `/${organizationId}/invitations/${cancelled.id}`,
          owner,
        ).expect(204);
        const expired = await invitedNewcomer();
        await expireAll();

        for (const { email, token } of [
          cancelled,
          expired,
          { email: 'unknown@example.com', token: 'not-a-token' },
        ]) {
          const res = await register(email, token).expect(422);
          expect(res.body.type).toBe('/problems/invalid_invitation_token');
          await expect(accountOf(email)).resolves.toBeUndefined();
        }
      });

      it('answers 403 for another email, creates no account and the invitation stays', async () => {
        const { email, token } = await invitedNewcomer();

        const res = await register('other@example.com', token).expect(403);

        expect(res.body.type).toBe('/problems/invitation_email_mismatch');
        await expect(accountOf('other@example.com')).resolves.toBeUndefined();
        await register(email, token).expect(201);
      });

      it('answers 409 when the email has an account, and the invitation stays', async () => {
        const { invitee, token } = await invited();

        const res = await register(invitee.email, token).expect(409);

        expect(res.body.type).toBe('/problems/email_already_registered');
        await accept(invitee, token).expect(200);
      });
    });
  });

  describe('Lists of members, counts and inviters', () => {
    // An account whose email starts with `name`, unique across the tests.
    // With `accountName`, the account has that name; without, none.
    const named = async (
      name: string,
      accountName?: string,
    ): Promise<Caller> => {
      const email = `${name}.${++emails}@example.com`;
      const { userId, cookie } = await signIn(app, email, {
        name: accountName,
      });
      return { id: userId, email: email.toLowerCase(), token: cookie };
    };
    // A new organization "Acme" with `members`, joined in this order.
    const acme = async (
      ...members: [Caller, OrganizationRole][]
    ): Promise<string> => {
      const repository = app.get(OrganizationsRepository);
      const { id } = await repository.create('Acme');
      for (const [caller, role] of members) {
        await repository.addMember(id, caller.id, role);
      }
      return id;
    };
    const members = (id: string, query: string, caller: Caller) =>
      http('get', `/${id}/members${query}`, caller);
    // Every member, following `nextCursor` a page of `limit` at a time.
    const walkMembers = async (id: string, caller: Caller, limit: number) => {
      const pages: MemberResponse[][] = [];
      let cursor: string | null = null;
      do {
        const query: string = cursor
          ? `?limit=${limit}&cursor=${cursor}`
          : `?limit=${limit}`;
        const res = await members(id, query, caller).expect(200);
        memberResponseSchema.array().parse(res.body.items);
        pages.push(res.body.items);
        cursor = res.body.nextCursor;
      } while (cursor !== null);
      return pages;
    };

    it('CA-09: finds the members by a part of their email, whatever the case', async () => {
      const ana = await named('ana');
      const bianca = await named('Bianca');
      const caio = await named('caio');
      const id = await acme(
        [ana, 'owner'],
        [bianca, 'member'],
        [caio, 'member'],
      );

      const all = await members(id, '', caio).expect(200);
      const found = await members(id, '?q=BIA', caio).expect(200);

      expect(all.body.items).toHaveLength(3);
      expect(found.body).toEqual({
        items: [
          {
            userId: bianca.id,
            email: bianca.email,
            name: null,
            photoUrl: null,
            role: 'member',
            joinedAt: expect.any(String),
          },
        ],
        nextCursor: null,
      });
    });

    it('CA-10: lists the members in the order they joined, page after page, with no one repeated', async () => {
      // Zeca's account is the newest, but he joined first: the order of the
      // accounts is not the order of the organization.
      const ana = await named('ana');
      const maria = await named('maria');
      const zeca = await named('zeca');
      const id = await acme(
        [zeca, 'owner'],
        [ana, 'member'],
        [maria, 'member'],
      );

      const pages = await walkMembers(id, ana, 2);

      expect(pages.map((page) => page.map((item) => item.userId))).toEqual([
        [zeca.id, ana.id],
        [maria.id],
      ]);
    });

    it('CA-11: gives the counts of members and owners, and who sent each invitation', async () => {
      const ana = await named('ana');
      const bia = await named('bia');
      const caio = await named('caio');
      const id = await acme([ana, 'owner'], [bia, 'owner'], [caio, 'member']);
      await http('post', `/${id}/invitations`, ana)
        .send({ email: 'eva@example.com', role: 'member' })
        .expect(201);

      const organization = await http('get', `/${id}`, caio).expect(200);
      const invitations = await http('get', `/${id}/invitations`, bia).expect(
        200,
      );

      expect(organization.body).toMatchObject({
        id,
        memberCount: 3,
        ownerCount: 2,
      });
      organizationResponseSchema.parse(organization.body);
      expect(invitations.body.items).toEqual([
        expect.objectContaining({
          email: 'eva@example.com',
          invitedBy: {
            id: ana.id,
            email: ana.email,
            name: null,
            photoUrl: null,
          },
        }),
      ]);
      invitationResponseSchema.array().parse(invitations.body.items);
    });

    it('walks the members who joined at the same instant without repeating or skipping anyone', async () => {
      const callers = [
        await named('a'),
        await named('b'),
        await named('c'),
        await named('d'),
      ];
      const { id } = await app.get(OrganizationsRepository).create('Acme');
      // One statement: one `now()` for every row.
      await testDatabase(app)
        .insert(organizationMembers)
        .values(
          callers.map((caller) => ({
            organizationId: id,
            userId: caller.id,
            role: 'owner' as const,
          })),
        );

      const pages = await walkMembers(id, callers[0], 1);

      expect(pages.flat().map((item) => item.userId)).toEqual(
        callers.map((caller) => caller.id).sort(),
      );
    });

    it('treats the wildcards of the search as text, and a blank search as none', async () => {
      const percent = await named('100%sure');
      const plain = await named('100xsure');
      const id = await acme([percent, 'owner'], [plain, 'member']);

      const wildcard = await members(id, '?q=100%25', plain).expect(200);
      const blank = await members(id, '?q=%20%20', plain).expect(200);

      expect(
        wildcard.body.items.map((item: MemberResponse) => item.userId),
      ).toEqual([percent.id]);
      expect(blank.body.items).toHaveLength(2);
    });

    it('answers 400 for a search over 200 characters', async () => {
      const res = await members(
        organizationId,
        `?q=${'a'.repeat(201)}`,
        member,
      ).expect(400);

      expect(res.body.type).toBe('/problems/validation_error');
      expect(res.body.errors).toEqual([expect.objectContaining({ path: 'q' })]);
    });

    it.each([
      ['the id of a member, the cursor of before', () => owner.id],
      ['text that is not a cursor', () => 'not-a-cursor'],
    ])('answers 400 for %s as the cursor', async (_, cursor) => {
      const res = await members(
        organizationId,
        `?cursor=${cursor()}`,
        member,
      ).expect(400);

      expect(res.body.type).toBe('/problems/validation_error');
      expect(res.body.errors).toEqual([
        expect.objectContaining({ path: 'cursor' }),
      ]);
    });

    it('gives the counts in every response of an organization', async () => {
      const created = await http('post', '', owner)
        .send({ name: 'Globex' })
        .expect(201);
      const list = await http('get', '', member).expect(200);
      const renamed = await http('patch', `/${organizationId}`, admin)
        .send({ name: 'Acme Inc.' })
        .expect(200);

      expect(created.body).toMatchObject({ memberCount: 1, ownerCount: 1 });
      expect(list.body.items).toEqual([
        expect.objectContaining({
          id: organizationId,
          memberCount: 3,
          ownerCount: 1,
        }),
      ]);
      expect(renamed.body).toMatchObject({
        name: 'Acme Inc.',
        memberCount: 3,
        ownerCount: 1,
      });
      for (const body of [created.body, renamed.body, ...list.body.items]) {
        organizationResponseSchema.parse(body);
      }
    });

    it('CA-05 (005-conta-redesign): gives the name of the members and of who invited, `null` for an account without one', async () => {
      const ana = await named('ana', 'Ana Souza');
      const bia = await named('bia');
      const id = await acme([ana, 'owner'], [bia, 'member']);
      const sent = await http('post', `/${id}/invitations`, ana)
        .send({ email: 'eva@example.com', role: 'member' })
        .expect(201);

      const list = await members(id, '', ana).expect(200);
      const invitations = await http('get', `/${id}/invitations`, ana).expect(
        200,
      );

      expect(list.body.items).toEqual([
        expect.objectContaining({ userId: ana.id, name: 'Ana Souza' }),
        expect.objectContaining({ userId: bia.id, name: null }),
      ]);
      memberResponseSchema.array().parse(list.body.items);
      const inviter = {
        id: ana.id,
        email: ana.email,
        name: 'Ana Souza',
        photoUrl: null,
      };
      expect(sent.body.invitedBy).toEqual(inviter);
      expect(invitations.body.items).toEqual([
        expect.objectContaining({ invitedBy: inviter }),
      ]);
      invitationResponseSchema.array().parse(invitations.body.items);
    });

    it('CA-24: gives the photo of Ana as a member and as who invited, the photoUrl of her account', async () => {
      const ana = await named('ana', 'Ana Souza');
      const bia = await named('bia');
      const id = await acme([ana, 'owner'], [bia, 'admin']);
      const photoUrl = await uploadPhoto(app, ana.token);
      await http('post', `/${id}/invitations`, ana)
        .send({ email: 'eva@example.com', role: 'member' })
        .expect(201);

      const list = await members(id, '', bia).expect(200);
      const invitations = await http('get', `/${id}/invitations`, bia).expect(
        200,
      );
      const me = await request(app.getHttpServer())
        .get('/api/v1/users/me')
        .set('Cookie', ana.token)
        .expect(200);

      expect(photoUrl).toMatch(/\/photos\/[0-9a-f-]{36}\.webp$/);
      expect(list.body.items).toEqual([
        expect.objectContaining({ userId: ana.id, photoUrl }),
        expect.objectContaining({ userId: bia.id, photoUrl: null }),
      ]);
      memberResponseSchema.array().parse(list.body.items);
      expect(invitations.body.items).toEqual([
        expect.objectContaining({
          invitedBy: {
            id: ana.id,
            email: ana.email,
            name: 'Ana Souza',
            photoUrl,
          },
        }),
      ]);
      invitationResponseSchema.array().parse(invitations.body.items);
      expect(me.body.photoUrl).toBe(photoUrl);
    });

    it('CA-21 (005-conta-redesign): names who invites in the email by their name and email, or by the email alone', async () => {
      const ana = await named('ana', 'Ana Souza');
      const bia = await named('bia');
      const id = await acme([ana, 'owner'], [bia, 'owner']);

      await http('post', `/${id}/invitations`, ana)
        .send({ email: 'eva@example.com', role: 'member' })
        .expect(201);
      await http('post', `/${id}/invitations`, bia)
        .send({ email: 'caio@example.com', role: 'member' })
        .expect(201);

      const toEva = mailbox(app).assertSent({ to: 'eva@example.com' });
      const toCaio = mailbox(app).assertSent({ to: 'caio@example.com' });
      expect(toEva.text).toContain(`Ana Souza (${ana.email}) convidou você`);
      expect(toEva.html).toContain(`Ana Souza (${ana.email})`);
      expect(toCaio.text).toContain(`${bia.email} convidou você`);
      expect(toCaio.text).not.toContain(`(${bia.email})`);
      expect(toCaio.text).not.toContain('Sem nome');
    });

    it('names who removes a member by their name and email in the email', async () => {
      const ana = await named('ana', 'Ana Souza');
      const bia = await named('bia');
      const id = await acme([ana, 'owner'], [bia, 'member']);

      await http('delete', `/${id}/members/${bia.id}`, ana).expect(204);

      const mail = mailbox(app).assertSent({ to: bia.email });
      expect(mail.text).toContain(`Ana Souza (${ana.email})`);
    });

    it('gives who invited, with their email, in the response of the invitation', async () => {
      const res = await http('post', `/${organizationId}/invitations`, admin)
        .send({ email: 'eva@example.com', role: 'member' })
        .expect(201);

      expect(res.body.invitedBy).toEqual({
        id: admin.id,
        email: admin.email,
        name: null,
        photoUrl: null,
      });
      invitationResponseSchema.parse(res.body);
    });
  });

  describe('POST /organizations/:organizationId/transfer', () => {
    const transfer = (caller: Caller, userId: unknown) =>
      http('post', `/${organizationId}/transfer`, caller).send({ userId });

    it('CA-01: answers 200 with the caller now an admin; the member becomes an owner and the other owners stay', async () => {
      const ana = owner;
      const bia = await join('owner');
      const caio = admin;

      const res = await transfer(ana, caio.id).expect(200);

      expect(res.body).toMatchObject({
        id: organizationId,
        name: 'Acme',
        logoUrl: null,
        role: 'admin',
      });
      organizationResponseSchema.parse(res.body);
      await expect(rolesOf(ana)).resolves.toEqual({
        [ana.id]: 'admin',
        [bia.id]: 'owner',
        [caio.id]: 'owner',
        [member.id]: 'member',
      });
    });

    it('CA-02: answers 409 already_owner for an owner, and no role changes', async () => {
      const bia = await join('owner');
      const before = await rolesOf(owner);

      const res = await transfer(owner, bia.id).expect(409);

      expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
      expect(res.body).toMatchObject({
        type: '/problems/already_owner',
        detail: 'The member is already an owner of the organization.',
      });
      await expect(rolesOf(owner)).resolves.toEqual(before);
    });

    it('CA-03: answers 403 forbidden to an admin, and no role changes', async () => {
      const before = await rolesOf(owner);

      const res = await transfer(admin, member.id).expect(403);

      expect(res.body.type).toBe('/problems/forbidden');
      await expect(rolesOf(owner)).resolves.toEqual(before);
    });

    it('CA-04: mails the new owner, with who transferred and the link to the organization, and no one else', async () => {
      await transfer(owner, admin.id).expect(200);

      const mail = mailbox(app).assertSent({ to: admin.email });
      expect(mail.subject).toBe('Você agora é proprietário da Acme');
      expect(mail.text).toContain(owner.email);
      expect(mail.text).toContain(
        `${owner.email} passou a você a propriedade da organização Acme.`,
      );
      expect(mail.text).toContain(
        'Como proprietário, você gerencia os membros, os convites e a organização, e pode transferir a propriedade ou excluir a organização.',
      );
      expect(mail.link(`/organizations/${organizationId}`).href).toBe(
        `https://app.example.com/organizations/${organizationId}`,
      );
      mailbox(app).assertNotSent({ to: owner.email });
      expect(mailbox(app).mails).toHaveLength(1);
    });

    it('CA-05: answers 200 and keeps the transfer when the email cannot be sent', async () => {
      failNextMail();

      const res = await transfer(owner, admin.id).expect(200);

      expect(res.body.role).toBe('admin');
      await expect(rolesOf(admin)).resolves.toMatchObject({
        [admin.id]: 'owner',
        [owner.id]: 'admin',
      });
    });

    it('answers 400 for the caller themselves, with the error on userId', async () => {
      const res = await transfer(owner, owner.id).expect(400);

      expect(res.body.type).toBe('/problems/validation_error');
      expect(res.body.errors).toEqual([
        expect.objectContaining({ path: 'userId' }),
      ]);
    });

    it('answers 400 for a userId that is not a UUID', async () => {
      const res = await transfer(owner, 'abc').expect(400);

      expect(res.body.errors[0].path).toBe('userId');
    });

    it('answers 404 member_not_found for a user who is not a member', async () => {
      const outsider = await account();

      const res = await transfer(owner, outsider.id).expect(404);

      expect(res.body.type).toBe('/problems/member_not_found');
    });

    it('answers 404 organization_not_found to someone who is not a member', async () => {
      const res = await transfer(await account(), member.id).expect(404);

      expect(res.body.type).toBe('/problems/organization_not_found');
    });

    it('answers 403 email_unverified to an owner whose email is not verified', async () => {
      const unverified = await join('owner', { verified: false });

      const res = await transfer(unverified, member.id).expect(403);

      expect(res.body.type).toBe('/problems/email_unverified');
    });

    it('answers 401 without a session', async () => {
      await request(app.getHttpServer())
        .post(`/api/v1/organizations/${organizationId}/transfer`)
        .send({ userId: member.id })
        .expect(401);
    });

    it('revokes the invitations the caller sent as admin, and keeps those as member', async () => {
      const invite = async (role: string) => {
        const invitee = await account();
        await http('post', `/${organizationId}/invitations`, owner)
          .send({ email: invitee.email, role })
          .expect(201);
        const token = mailbox(app)
          .assertSent({ to: invitee.email })
          .link('/accept-invitation')
          .searchParams.get('token')!;
        return { invitee, token };
      };
      const accept = ({ invitee, token }: { invitee: Caller; token: string }) =>
        http('post', '/invitations/accept', invitee).send({ token });
      const asAdmin = await invite('admin');
      const asMember = await invite('member');

      await transfer(owner, admin.id).expect(200);

      await accept(asAdmin).expect(422);
      await accept(asMember).expect(200);
    });
  });

  describe('DELETE /organizations/:organizationId', () => {
    const remove = (caller: Caller) =>
      http('delete', `/${organizationId}`, caller);
    // The rows of the organization left in each table.
    const countWhere = async () => {
      const db = testDatabase(app);
      const ofIt = (rows: { organizationId: string }[]) =>
        rows.filter((row) => row.organizationId === organizationId).length;
      return {
        tasks: ofIt(await db.select().from(tasks)),
        members: ofIt(await db.select().from(organizationMembers)),
        invitations: ofIt(await db.select().from(organizationInvitations)),
      };
    };

    it('CA-06: answers 204 and deletes the organization with its tasks, memberships and invitations', async () => {
      const ana = owner;
      const bia = await join('owner');
      const caio = member;
      await testDatabase(app)
        .insert(tasks)
        .values([
          { organizationId, title: 'First', createdBy: ana.id },
          { organizationId, title: 'Second', createdBy: bia.id },
        ]);
      await http('post', `/${organizationId}/invitations`, ana)
        .send({ email: 'eva@example.com', role: 'member' })
        .expect(201);
      await expect(countWhere()).resolves.toEqual({
        tasks: 2,
        members: 4,
        invitations: 1,
      });

      await remove(ana).expect(204, '');

      for (const caller of [ana, bia, caio]) {
        const res = await http('get', `/${organizationId}`, caller).expect(404);
        expect(res.body.type).toBe('/problems/organization_not_found');
      }
      await expect(countWhere()).resolves.toEqual({
        tasks: 0,
        members: 0,
        invitations: 0,
      });
    });

    it('CA-07: answers 403 forbidden to an admin, and the organization stays', async () => {
      const res = await remove(admin).expect(403);

      expect(res.body.type).toBe('/problems/forbidden');
      await http('get', `/${organizationId}`, owner).expect(200);
    });

    it('answers 404 to someone who is not a member, and once deleted', async () => {
      const outsider = await remove(await account()).expect(404);
      await remove(owner).expect(204);
      const deleted = await remove(owner).expect(404);

      for (const res of [outsider, deleted]) {
        expect(res.body.type).toBe('/problems/organization_not_found');
      }
    });

    it('answers 403 email_unverified to an owner whose email is not verified', async () => {
      const unverified = await join('owner', { verified: false });

      const res = await remove(unverified).expect(403);

      expect(res.body.type).toBe('/problems/email_unverified');
    });

    it('answers 401 without a session', async () => {
      await request(app.getHttpServer())
        .delete(`/api/v1/organizations/${organizationId}`)
        .expect(401);
    });
  });

  describe('the email to who is removed', () => {
    it('CA-08: mails the member removed, with who removed them, and not one who leaves', async () => {
      const bia = member;
      const caio = await join('member');

      await http(
        'delete',
        `/${organizationId}/members/${bia.id}`,
        owner,
      ).expect(204);
      await http('delete', `/${organizationId}/membership`, caio).expect(204);

      const mail = mailbox(app).assertSent({ to: bia.email });
      expect(mail.subject).toBe('Você foi removido da Acme');
      expect(mail.text).toContain(owner.email);
      expect(mail.text).toContain(
        'Você não vê mais as tarefas da Acme. Para voltar, peça um novo convite a um proprietário ou administrador da organização.',
      );
      mailbox(app).assertNotSent({ to: caio.email });
    });

    it('answers 204 and keeps the removal when the email cannot be sent', async () => {
      failNextMail();

      await http(
        'delete',
        `/${organizationId}/members/${member.id}`,
        owner,
      ).expect(204);

      await http('get', `/${organizationId}`, member).expect(404);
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
