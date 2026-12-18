import { createHash, randomBytes } from 'node:crypto';
import { PasswordHasher } from '@nestjs/authentication';
import { MailError } from '@nestjs/mail';
import type { NestNodeApplication } from '@nestjs/platform-node';
import request from 'supertest';
import { accountDeletionPreviewResponseSchema } from '../src/account/account.mapper.js';
import { AppModule } from '../src/app.module.js';
import { invitationResponseSchema } from '../src/organizations/organizations.mapper.js';
import { OrganizationsRepository } from '../src/organizations/organizations.repository.js';
import {
  organizationInvitations,
  type OrganizationRole,
  organizations,
} from '../src/organizations/organizations.table.js';
import { taskResponseSchema } from '../src/tasks/tasks.mapper.js';
import { tasks } from '../src/tasks/tasks.table.js';
import { UsersService } from '../src/users/users.service.js';
import {
  createTestApp,
  mailbox,
  PROBLEM_JSON,
  sessionCookie,
  signIn,
} from './create-test-app.js';
import { testDatabase } from './database/postgres-database.js';
import { download, uploadLogo, uploadPhoto } from './storage/images.js';

const PASSWORD = 'correct horse battery';

interface Account {
  id: string;
  email: string;
  cookie: string;
}

/** An account with `PASSWORD`, signed in. */
async function accountWithPassword(
  app: NestNodeApplication,
  email: string,
): Promise<Account> {
  const { cookie, userId } = await signIn(app, email);
  const hash = await app.get(PasswordHasher).hash(PASSWORD);
  await app.get(UsersService, { strict: false }).setPasswordHash(userId, hash);
  return { id: userId, email, cookie };
}

const deleteAccount = (
  app: NestNodeApplication,
  cookie: string | undefined,
  body: object,
) => {
  const req = request(app.getHttpServer()).delete('/api/v1/users/me');
  if (cookie) req.set('Cookie', cookie);
  return req.send(body);
};

describe('Account deletion (e2e)', () => {
  let app: NestNodeApplication;
  let emails = 0;

  // A new address per test: the suite shares one database.
  const account = (name: string) =>
    accountWithPassword(app, `${name}${++emails}@example.com`);
  const remove = (cookie: string | undefined, body: object) =>
    deleteAccount(app, cookie, body);
  const preview = (cookie: string) =>
    request(app.getHttpServer())
      .get('/api/v1/users/me/deletion')
      .set('Cookie', cookie);
  const me = (cookie: string) =>
    request(app.getHttpServer()).get('/api/v1/users/me').set('Cookie', cookie);
  const login = (email: string) =>
    request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email, password: PASSWORD });
  const get = (path: string, cookie: string) =>
    request(app.getHttpServer())
      .get(`/api/v1/organizations${path}`)
      .set('Cookie', cookie);

  // An organization with its members, each with their role.
  const organization = async (
    name: string,
    members: [Account, OrganizationRole][],
  ): Promise<string> => {
    const repository = app.get(OrganizationsRepository);
    const { id } = await repository.create(name);
    for (const [member, role] of members) {
      await repository.addMember(id, member.id, role);
    }
    return id;
  };
  // A pending invitation, and the token of its link.
  const invitation = async (
    organizationId: string,
    email: string,
    invitedBy: Account,
  ): Promise<string> => {
    const token = randomBytes(32).toString('base64url');
    await testDatabase(app)
      .insert(organizationInvitations)
      .values({
        organizationId,
        email,
        role: 'member',
        invitedBy: invitedBy.id,
        tokenHash: createHash('sha256').update(token).digest('hex'),
        expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
      });
    return token;
  };
  const organizationExists = async (id: string) =>
    (await testDatabase(app).select().from(organizations)).some(
      (row) => row.id === id,
    );
  const memberIds = async (organizationId: string, caller: Account) =>
    (
      await get(`/${organizationId}/members?limit=100`, caller.cookie).expect(
        200,
      )
    ).body.items.map((item: { userId: string }) => item.userId);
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

  beforeEach(() => {
    mailbox(app).clear();
  });

  it('CA-14 (005-conta-redesign): previews the organizations that block the deletion and the ones that go with it', async () => {
    const ana = await account('ana');
    const bia = await account('bia');
    const caio = await account('caio');
    const acme = await organization('Acme', [
      [ana, 'owner'],
      [bia, 'member'],
    ]);
    const solo = await organization('Solo', [[ana, 'owner']]);
    // Another owner stays: neither blocks nor goes.
    await organization('Beta', [
      [ana, 'owner'],
      [caio, 'owner'],
    ]);

    const res = await preview(ana.cookie).expect(200);

    expect(accountDeletionPreviewResponseSchema.parse(res.body)).toEqual({
      blockingOrganizations: [{ id: acme, name: 'Acme' }],
      organizationsToDelete: [{ id: solo, name: 'Solo' }],
    });
  });

  it('CA-15 (005-conta-redesign): answers 204, deletes the organization of one member and leaves the others, keeping the tasks and invitations', async () => {
    const ana = await account('ana');
    const caio = await account('caio');
    const solo = await organization('Solo', [[ana, 'owner']]);
    const beta = await organization('Beta', [
      [caio, 'owner'],
      [ana, 'member'],
    ]);
    const [soloTask, betaTask] = await testDatabase(app)
      .insert(tasks)
      .values([
        { organizationId: solo, title: 'Solo task', createdBy: ana.id },
        {
          organizationId: beta,
          title: 'Beta task',
          createdBy: ana.id,
          assigneeId: ana.id,
        },
      ])
      .returning();
    await invitation(beta, 'eva@example.com', ana);

    const res = await remove(ana.cookie, { password: PASSWORD }).expect(
      204,
      '',
    );

    const setCookie = [res.headers['set-cookie'] ?? []].flat() as string[];
    expect(setCookie).toContainEqual(expect.stringMatching(/^__Host-sid=;/));
    await me(ana.cookie).expect(401);
    expect(await organizationExists(solo)).toBe(false);
    const db = testDatabase(app);
    expect(
      (await db.select().from(tasks)).map((task) => task.id),
    ).not.toContain(soloTask.id);
    await expect(memberIds(beta, caio)).resolves.toEqual([caio.id]);
    const task = await get(`/${beta}/tasks/${betaTask.id}`, caio.cookie).expect(
      200,
    );
    expect(taskResponseSchema.parse(task.body)).toMatchObject({
      author: null,
      assignee: null,
    });
    const invitations = await get(`/${beta}/invitations`, caio.cookie).expect(
      200,
    );
    expect(invitations.body.items).toHaveLength(1);
    expect(invitationResponseSchema.parse(invitations.body.items[0])).toEqual(
      expect.objectContaining({ email: 'eva@example.com', invitedBy: null }),
    );
  });

  it('CA-16 (005-conta-redesign): answers 409 sole_owner and changes nothing when the account is the only owner of an organization with other members', async () => {
    const ana = await account('ana');
    const bia = await account('bia');
    const acme = await organization('Acme', [
      [ana, 'owner'],
      [bia, 'member'],
    ]);
    // Would go with the account, were it not blocked.
    const solo = await organization('Solo', [[ana, 'owner']]);

    const res = await remove(ana.cookie, { password: PASSWORD }).expect(409);

    expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
    expect(res.body).toEqual({
      type: '/problems/sole_owner',
      title: 'Conflict',
      status: 409,
      detail:
        'The account is the only owner of organizations with other members.',
      instance: '/api/v1/users/me',
      requestId: expect.any(String),
    });
    await me(ana.cookie).expect(200);
    await expect(memberIds(acme, ana)).resolves.toEqual([ana.id, bia.id]);
    expect(await organizationExists(solo)).toBe(true);
    expect(mailbox(app).mails).toHaveLength(0);
  });

  it('CA-17 (005-conta-redesign): answers 422 invalid_password for a wrong password, and the account and its session go on', async () => {
    const ana = await account('ana');
    const solo = await organization('Solo', [[ana, 'owner']]);

    const res = await remove(ana.cookie, { password: 'not the password' });

    expect(res.status).toBe(422);
    expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
    expect(res.headers['set-cookie']).toBeUndefined();
    expect(res.body).toMatchObject({
      type: '/problems/invalid_password',
      status: 422,
      instance: '/api/v1/users/me',
    });
    await me(ana.cookie).expect(200);
    await login(ana.email).expect(200);
    expect(await organizationExists(solo)).toBe(true);
    expect(mailbox(app).mails).toHaveLength(0);
  });

  it('CA-19 (005-conta-redesign): mails the deleted account only, with the organizations deleted along', async () => {
    const ana = await account('ana');
    await organization('Solo', [[ana, 'owner']]);

    await remove(ana.cookie, { password: PASSWORD }).expect(204);

    expect(mailbox(app).mails).toHaveLength(1);
    const mail = mailbox(app).assertSent({ to: ana.email });
    expect(mail.subject).toBe('Sua conta foi excluída');
    for (const text of [mail.html, mail.text]) {
      expect(text).toContain('A conta e os dados dela foram apagados.');
      expect(text).toContain(
        'Estas organizações, em que você era o único membro, foram excluídas junto, com as tarefas delas:',
      );
      expect(text).toContain('Solo');
      expect(text).toContain(
        'Você pode criar uma conta nova com este email quando quiser.',
      );
      expect(text).toContain(
        'Se não foi você quem excluiu a conta, alguém entrou nela com a sua senha. Crie uma conta nova com uma senha que não use em outro lugar.',
      );
    }
    expect(mail.html).toMatch(
      /A sua conta foi excluída em \d{2}\/\d{2}\/\d{4} \d{2}:\d{2} \(UTC\)\./,
    );
  });

  it('CA-26: deleting the account deletes the file of its photo and the one of the logo of the organization that goes with it', async () => {
    const ana = await account('ana');
    const solo = await organization('Solo', [[ana, 'owner']]);
    const photoUrl = await uploadPhoto(app, ana.cookie);
    const logoUrl = await uploadLogo(app, ana.cookie, solo);
    const status = async (url: string) => (await download(url)).status;
    expect([await status(photoUrl), await status(logoUrl)]).toEqual([200, 200]);

    await remove(ana.cookie, { password: PASSWORD }).expect(204);

    expect([await status(photoUrl), await status(logoUrl)]).toEqual([404, 404]);
  });

  it('mails no list when no organization went with the account', async () => {
    const ana = await account('ana');

    await remove(ana.cookie, { password: PASSWORD }).expect(204);

    const mail = mailbox(app).assertSent({ to: ana.email });
    expect(mail.html).not.toContain('Estas organizações');
    expect(mail.html).toContain('A conta e os dados dela foram apagados.');
  });

  it('CA-20 (005-conta-redesign): answers 204 when the email cannot be sent, and the account is deleted', async () => {
    const ana = await account('ana');
    failNextMail();

    await remove(ana.cookie, { password: PASSWORD }).expect(204);

    await login(ana.email).expect(401);
    expect(mailbox(app).mails).toHaveLength(0);
  });

  it('previews two empty lists for an account with no organization', async () => {
    const ana = await account('ana');

    const res = await preview(ana.cookie).expect(200);

    expect(res.body).toEqual({
      blockingOrganizations: [],
      organizationsToDelete: [],
    });
  });

  it('ends every session of the account, not only the one of the request', async () => {
    const ana = await account('ana');
    const other = await sessionCookie(app, ana.id);

    await remove(ana.cookie, { password: PASSWORD }).expect(204);

    await me(other).expect(401);
  });

  it('frees the email for a new sign-up, and the link of an invitation to a deleted organization stops working', async () => {
    const ana = await account('ana');
    const bia = await account('bia');
    const solo = await organization('Solo', [[ana, 'owner']]);
    const token = await invitation(solo, bia.email, ana);

    await remove(ana.cookie, { password: PASSWORD }).expect(204);

    await request(app.getHttpServer())
      .post('/api/v1/auth/register')
      .send({ name: 'Ana', email: ana.email, password: PASSWORD })
      .expect(201);
    const res = await request(app.getHttpServer())
      .post('/api/v1/organizations/invitations/accept')
      .set('Cookie', bia.cookie)
      .send({ token })
      .expect(422);
    expect(res.body.type).toBe('/problems/invalid_invitation_token');
  });

  it('lets an admin leave an organization with an owner, and keeps the invitations they sent', async () => {
    const ana = await account('ana');
    const caio = await account('caio');
    const beta = await organization('Beta', [
      [caio, 'owner'],
      [ana, 'admin'],
    ]);
    await invitation(beta, 'duda@example.com', ana);

    await remove(ana.cookie, { password: PASSWORD }).expect(204);

    await expect(memberIds(beta, caio)).resolves.toEqual([caio.id]);
    const invitations = await get(`/${beta}/invitations`, caio.cookie).expect(
      200,
    );
    expect(invitations.body.items).toEqual([
      expect.objectContaining({ email: 'duda@example.com', invitedBy: null }),
    ]);
  });

  it('answers 400 validation_error without a password', async () => {
    const ana = await account('ana');

    const res = await remove(ana.cookie, {}).expect(400);

    expect(res.body.type).toBe('/problems/validation_error');
    await me(ana.cookie).expect(200);
  });

  it('answers 401 without a session, on both routes', async () => {
    await remove(undefined, { password: PASSWORD }).expect(401);
    await request(app.getHttpServer())
      .get('/api/v1/users/me/deletion')
      .expect(401);
  });
});

describe('Account deletion, rate limited (e2e)', () => {
  let app: NestNodeApplication;

  beforeAll(async () => {
    app = await createTestApp({ imports: [AppModule] }, { rateLimit: true });
  });

  afterAll(async () => {
    await app.close();
  });

  it('answers 429 with Retry-After to the 11th call of an account in a minute, whatever its IP', async () => {
    const { cookie } = await accountWithPassword(app, 'limited@example.com');
    const attempt = (ip: string) =>
      deleteAccount(app, cookie, { password: 'wrong guess' }).set(
        'X-Forwarded-For',
        ip,
      );
    // From two addresses, taking turns: the limit counts the account.
    const ip = (i: number) => (i % 2 ? '203.0.113.1' : '203.0.113.2');
    for (let i = 0; i < 10; i++) await attempt(ip(i)).expect(422);

    const res = await attempt(ip(10)).expect(429);

    expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
    expect(Number(res.headers['retry-after'])).toBeGreaterThan(0);
    expect(res.body.type).toBe('/problems/too_many_requests');
  });
});
