import type { NestNodeApplication } from '@nestjs/platform-node';
import { Storage } from '@nestjs/storage';
import sharp from 'sharp';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { organizationResponseSchema } from '../src/organizations/organizations.mapper.js';
import { OrganizationsRepository } from '../src/organizations/organizations.repository.js';
import type { OrganizationRole } from '../src/organizations/organizations.table.js';
import { createTestApp, PROBLEM_JSON, signIn } from './create-test-app.js';
import { BLUE, colorAt, download, solid } from './storage/images.js';
import { testStorageConfig } from './storage/test-storage.js';

interface Account {
  cookie: string;
  userId: string;
}

describe('Organization logo (e2e)', () => {
  let app: NestNodeApplication;
  let emails = 0;
  let png: Buffer;
  const { publicUrl } = testStorageConfig();

  const http = () => request(app.getHttpServer());

  const account = (name: string): Promise<Account> =>
    signIn(app, `${name}${++emails}@example.com`);

  // An organization with its members, each with their role.
  const organization = async (
    members: [Account, OrganizationRole][],
  ): Promise<string> => {
    const repository = app.get(OrganizationsRepository);
    const { id } = await repository.create('Acme');
    for (const [member, role] of members) {
      await repository.addMember(id, member.userId, role);
    }
    return id;
  };

  const upload = (cookie: string, organizationId: string, image = png) =>
    http()
      .put(`/api/v1/organizations/${organizationId}/logo`)
      .set('Cookie', cookie)
      .attach('image', image, {
        filename: 'acme.png',
        contentType: 'image/png',
      });

  const removeLogo = (cookie: string, organizationId: string) =>
    http()
      .delete(`/api/v1/organizations/${organizationId}/logo`)
      .set('Cookie', cookie);

  const findOne = async (cookie: string, organizationId: string) =>
    (
      await http()
        .get(`/api/v1/organizations/${organizationId}`)
        .set('Cookie', cookie)
        .expect(200)
    ).body;

  // An organization whose owner has sent a logo, and the URL of that logo.
  const withLogo = async (members: [Account, OrganizationRole][] = []) => {
    const owner = await account('owner');
    const id = await organization([[owner, 'owner'], ...members]);
    const res = await upload(owner.cookie, id).expect(200);
    return { owner, id, logoUrl: res.body.logoUrl as string };
  };

  const disk = () => app.get(Storage).disk('images');

  beforeAll(async () => {
    app = await createTestApp({ imports: [AppModule] });
    png = await solid(300, 300, BLUE).png().toBuffer();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  afterAll(async () => {
    await app.close();
  });

  it('CA-19: an admin sends a logo, and gets the organization with a logoUrl under S3_PUBLIC_URL, ending in .webp', async () => {
    const caio = await account('caio');
    const acme = await organization([
      [await account('owner'), 'owner'],
      [caio, 'admin'],
    ]);

    const res = await upload(caio.cookie, acme).expect(200);

    expect(organizationResponseSchema.parse(res.body)).toMatchObject({
      id: acme,
      name: 'Acme',
      role: 'admin',
      memberCount: 2,
      ownerCount: 1,
    });
    expect(res.body.logoUrl).toMatch(
      new RegExp(`^${publicUrl}/logos/[0-9a-f-]{36}\\.webp$`),
    );
    expect((await findOne(caio.cookie, acme)).logoUrl).toBe(res.body.logoUrl);
  });

  it('CA-20: a wide logo fits whole in 256×256, on a transparent background', async () => {
    const owner = await account('owner');
    const acme = await organization([[owner, 'owner']]);
    const wide = await solid(800, 200).png().toBuffer();

    const res = await upload(owner.cookie, acme, wide).expect(200);

    const stored = (await download(res.body.logoUrl)).body;
    expect(await sharp(stored).metadata()).toMatchObject({
      format: 'webp',
      width: 256,
      height: 256,
    });
    const { data } = await sharp(stored)
      .ensureAlpha()
      .raw()
      .toBuffer({ resolveWithObject: true });
    const alphaRow = (y: number) =>
      Array.from({ length: 256 }, (_, x) => data[(y * 256 + x) * 4 + 3]);
    expect(new Set(alphaRow(0))).toEqual(new Set([0]));
    expect(new Set(alphaRow(255))).toEqual(new Set([0]));
    expect(new Set(alphaRow(128))).toEqual(new Set([255]));
    expect(await colorAt(stored, 128, 128)).toBe('red');
  });

  it('CA-21: a member neither sends nor removes the logo: 403 forbidden, the logo stays and nothing reaches the bucket', async () => {
    const duda = await account('duda');
    const { id: acme, logoUrl } = await withLogo([[duda, 'member']]);
    const put = vi.spyOn(disk(), 'put');
    const remove = vi.spyOn(disk(), 'delete');

    const uploaded = await upload(duda.cookie, acme).expect(403);
    const removed = await removeLogo(duda.cookie, acme).expect(403);

    for (const res of [uploaded, removed]) {
      expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
      expect(res.body.type).toBe('/problems/forbidden');
    }
    expect(put).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
    expect((await findOne(duda.cookie, acme)).logoUrl).toBe(logoUrl);
    expect((await download(logoUrl)).status).toBe(200);
  });

  it('CA-22: someone who is not a member gets 404 organization_not_found, and nothing reaches the bucket', async () => {
    const eva = await account('eva');
    const { owner, id: acme, logoUrl } = await withLogo();
    const put = vi.spyOn(disk(), 'put');

    const uploaded = await upload(eva.cookie, acme).expect(404);
    const removed = await removeLogo(eva.cookie, acme).expect(404);

    for (const res of [uploaded, removed]) {
      expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
      expect(res.body.type).toBe('/problems/organization_not_found');
    }
    expect(put).not.toHaveBeenCalled();
    expect((await findOne(owner.cookie, acme)).logoUrl).toBe(logoUrl);
  });

  it('CA-23: DELETE answers 204, takes the logo away and deletes its file; again without a logo, 204', async () => {
    const { owner, id: acme, logoUrl } = await withLogo();

    await removeLogo(owner.cookie, acme).expect(204);

    expect((await findOne(owner.cookie, acme)).logoUrl).toBeNull();
    expect((await download(logoUrl)).status).toBe(404);
    await removeLogo(owner.cookie, acme).expect(204);
  });

  it('a new logo gets a new URL, and the previous file goes', async () => {
    const { owner, id: acme, logoUrl: previous } = await withLogo();

    const res = await upload(owner.cookie, acme).expect(200);

    expect(res.body.logoUrl).not.toBe(previous);
    expect((await download(res.body.logoUrl)).status).toBe(200);
    expect((await download(previous)).status).toBe(404);
  });

  it('CA-25: a member sees the same logoUrl in the list and in the organization', async () => {
    const bia = await account('bia');
    const { id: acme, logoUrl } = await withLogo([[bia, 'member']]);

    const list = await http()
      .get('/api/v1/organizations')
      .set('Cookie', bia.cookie)
      .expect(200);

    expect(logoUrl).not.toBeNull();
    expect(list.body.items).toEqual([
      expect.objectContaining({ id: acme, logoUrl }),
    ]);
    expect((await findOne(bia.cookie, acme)).logoUrl).toBe(logoUrl);
  });

  it('CA-27: deleting the organization deletes the file of its logo', async () => {
    const { owner, id: acme, logoUrl } = await withLogo();
    expect((await download(logoUrl)).status).toBe(200);

    await http()
      .delete(`/api/v1/organizations/${acme}`)
      .set('Cookie', owner.cookie)
      .expect(204);

    expect((await download(logoUrl)).status).toBe(404);
  });

  it('answers 400 validation_error without the image field', async () => {
    const owner = await account('owner');
    const acme = await organization([[owner, 'owner']]);

    const res = await http()
      .put(`/api/v1/organizations/${acme}/logo`)
      .set('Cookie', owner.cookie)
      .field('name', 'Acme')
      .expect(400);

    expect(res.body).toMatchObject({
      type: '/problems/validation_error',
      errors: [{ path: 'image', message: expect.any(String) }],
    });
  });

  it('answers 422 invalid_image to a file that is not an image, and keeps the logo', async () => {
    const { owner, id: acme, logoUrl } = await withLogo();

    const res = await upload(
      owner.cookie,
      acme,
      Buffer.from('this is not an image'),
    ).expect(422);

    expect(res.body).toMatchObject({
      type: '/problems/invalid_image',
      instance: `/api/v1/organizations/${acme}/logo`,
    });
    expect((await findOne(owner.cookie, acme)).logoUrl).toBe(logoUrl);
  });

  it('an account without its email verified neither sends nor removes: 403 email_unverified', async () => {
    const unverified = await signIn(app, `unverified${++emails}@example.com`, {
      verified: false,
    });
    const acme = await organization([[unverified, 'owner']]);

    const uploaded = await upload(unverified.cookie, acme).expect(403);
    const removed = await removeLogo(unverified.cookie, acme).expect(403);

    for (const res of [uploaded, removed]) {
      expect(res.body.type).toBe('/problems/email_unverified');
    }
  });
});

describe('Image uploads, rate limited (e2e)', () => {
  let app: NestNodeApplication;
  let png: Buffer;

  beforeAll(async () => {
    app = await createTestApp({ imports: [AppModule] }, { rateLimit: true });
    png = await solid(64, 64, BLUE).png().toBuffer();
  });

  afterAll(async () => {
    await app.close();
  });

  it('CA-12: the 11th upload of an account in a minute, the photo and the logo together, answers 429 with Retry-After', async () => {
    const ana = await signIn(app, 'ana-limit@example.com');
    const bia = await signIn(app, 'bia-limit@example.com');
    const repository = app.get(OrganizationsRepository);
    const { id: acme } = await repository.create('Acme');
    await repository.addMember(acme, ana.userId, 'owner');
    await repository.addMember(acme, bia.userId, 'owner');
    const photo = (cookie: string) =>
      request(app.getHttpServer())
        .put('/api/v1/users/me/photo')
        .set('Cookie', cookie)
        .attach('image', png, 'ana.png');
    const logo = (cookie: string) =>
      request(app.getHttpServer())
        .put(`/api/v1/organizations/${acme}/logo`)
        .set('Cookie', cookie)
        .attach('image', png, 'acme.png');
    for (let i = 0; i < 10; i++) {
      await (i % 2 === 0 ? photo : logo)(ana.cookie).expect(200);
    }

    for (const send of [photo, logo]) {
      const res = await send(ana.cookie).expect(429);
      expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
      expect(Number(res.headers['retry-after'])).toBeGreaterThan(0);
      expect(res.body.type).toBe('/problems/too_many_requests');
    }
    // Per account: another one still sends in the same minute.
    await logo(bia.cookie).expect(200);
    await photo(bia.cookie).expect(200);
  });
});
