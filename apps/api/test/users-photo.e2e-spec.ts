import type { NestNodeApplication } from '@nestjs/platform-node';
import { Storage } from '@nestjs/storage';
import sharp from 'sharp';
import request from 'supertest';
import { AppModule } from '../src/app.module.js';
import { userResponseSchema } from '../src/users/users.mapper.js';
import { UsersRepository } from '../src/users/users.repository.js';
import {
  createTestApp,
  logs,
  PROBLEM_JSON,
  signIn,
} from './create-test-app.js';
import { bucketDown } from './storage/bucket-down.js';
import { BLUE, colorAt, halves, solid } from './storage/images.js';
import { testStorageConfig } from './storage/test-storage.js';

const INVALID_IMAGE = {
  type: '/problems/invalid_image',
  title: 'Unprocessable Entity',
  status: 422,
  detail: 'The image must be a JPEG, PNG or WebP file of up to 2 MB',
  instance: '/api/v1/users/me/photo',
};

/** Downloads a URL the way a browser does: without the session. */
async function download(url: string) {
  const res = await fetch(url);
  return {
    status: res.status,
    contentType: res.headers.get('content-type'),
    cacheControl: res.headers.get('cache-control'),
    body: Buffer.from(await res.arrayBuffer()),
  };
}

describe('Account photo (e2e)', () => {
  let app: NestNodeApplication;
  let emails = 0;
  let jpeg: Buffer;
  const { publicUrl } = testStorageConfig();

  const http = () => request(app.getHttpServer());

  const upload = (
    cookie: string,
    image: Buffer,
    file: { filename: string; contentType: string } = {
      filename: 'ana.jpg',
      contentType: 'image/jpeg',
    },
  ) =>
    http()
      .put('/api/v1/users/me/photo')
      .set('Cookie', cookie)
      .attach('image', image, file);

  const me = async (cookie: string) =>
    (await http().get('/api/v1/users/me').set('Cookie', cookie).expect(200))
      .body;

  const account = (options?: { verified?: boolean }) =>
    signIn(app, `user${++emails}@example.com`, options);

  // An account with a photo already, and the URL of that photo.
  const withPhoto = async () => {
    const { cookie } = await account();
    const res = await upload(cookie, jpeg).expect(200);
    return { cookie, photoUrl: res.body.photoUrl as string };
  };

  const disk = () => app.get(Storage).disk('images');

  // The key of the file behind a URL of the bucket.
  const keyOf = (url: string) => url.slice(`${publicUrl}/`.length);

  // The warning of a file the bucket kept, logged by the request `requestId`.
  const deleteWarning = (requestId: string, key: string) =>
    logs(app).waitForLine(
      requestId,
      (l) => l.msg === 'Could not delete a stored file' && l.key === key,
    );

  beforeAll(async () => {
    app = await createTestApp({ imports: [AppModule] });
    jpeg = await solid(1024, 1024).jpeg().toBuffer();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  afterAll(async () => {
    await app.close();
  });

  it('CA-01: answers 200 with the account and a photoUrl under S3_PUBLIC_URL, ending in .webp', async () => {
    const { cookie } = await account();
    expect((await me(cookie)).photoUrl).toBeNull();

    const res = await upload(cookie, jpeg).expect(200);

    userResponseSchema.parse(res.body);
    expect(res.body.photoUrl).toMatch(
      new RegExp(`^${publicUrl}/photos/[0-9a-f-]{36}\\.webp$`),
    );
    expect((await me(cookie)).photoUrl).toBe(res.body.photoUrl);
  });

  it('CA-02: the photo is a public WebP of 256×256, cached for good', async () => {
    const { photoUrl } = await withPhoto();

    const file = await download(photoUrl);

    expect(file.status).toBe(200);
    expect(file.contentType).toBe('image/webp');
    expect(file.cacheControl).toContain('immutable');
    expect(await sharp(file.body).metadata()).toMatchObject({
      format: 'webp',
      width: 256,
      height: 256,
    });
  });

  it('CA-03: the photo has no EXIF, XMP or ICC, even when the file had them, with the GPS location', async () => {
    const { cookie } = await account();
    const tagged = await solid(600, 600)
      .withExif({
        IFD0: { Make: 'Camera', Model: 'Phone' },
        // The GPS IFD, with a location and its datum, which shows as text.
        IFD3: {
          GPSLatitudeRef: 'S',
          GPSLatitude: '23/1 33/1 0/1',
          GPSMapDatum: 'WGS-84',
        },
      })
      .withXmp(
        '<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"/></x:xmpmeta>',
      )
      .withIccProfile('p3')
      .jpeg()
      .toBuffer();
    const sent = await sharp(tagged).metadata();
    expect(sent.exif?.includes('WGS-84')).toBe(true);
    expect([!!sent.xmp, !!sent.icc]).toEqual([true, true]);

    const res = await upload(cookie, tagged).expect(200);

    const stored = await sharp(
      (await download(res.body.photoUrl)).body,
    ).metadata();
    expect(stored.exif).toBeUndefined();
    expect(stored.xmp).toBeUndefined();
    expect(stored.icc).toBeUndefined();
  });

  it('CA-04: a photo that is not square is cut in the center', async () => {
    const { cookie } = await account();

    const res = await upload(cookie, await halves(800, 400), {
      filename: 'wide.png',
      contentType: 'image/png',
    }).expect(200);

    const stored = (await download(res.body.photoUrl)).body;
    const metadata = await sharp(stored).metadata();
    expect(metadata).toMatchObject({ width: 256, height: 256 });
    expect(metadata.hasAlpha).toBe(false);
    // Down the middle, red just left of the center and blue just right of it.
    for (const y of [0, 128, 255]) {
      expect(await colorAt(stored, 0, y)).toBe('red');
      expect(await colorAt(stored, 120, y)).toBe('red');
      expect(await colorAt(stored, 136, y)).toBe('blue');
      expect(await colorAt(stored, 255, y)).toBe('blue');
    }
  });

  it('CA-05: a new photo gets a new URL, and the previous one answers 404', async () => {
    const { cookie, photoUrl: previous } = await withPhoto();

    const res = await upload(
      cookie,
      await solid(300, 300, BLUE).png().toBuffer(),
      {
        filename: 'other.png',
        contentType: 'image/png',
      },
    ).expect(200);

    expect(res.body.photoUrl).not.toBe(previous);
    expect((await download(res.body.photoUrl)).status).toBe(200);
    expect((await download(previous)).status).toBe(404);
  });

  it('CA-06: DELETE answers 204, takes the photo away and deletes its file', async () => {
    const { cookie, photoUrl } = await withPhoto();

    await http()
      .delete('/api/v1/users/me/photo')
      .set('Cookie', cookie)
      .expect(204);

    expect((await me(cookie)).photoUrl).toBeNull();
    expect((await download(photoUrl)).status).toBe(404);
  });

  it('CA-07: DELETE answers 204 without a photo', async () => {
    const { cookie } = await account();

    await http()
      .delete('/api/v1/users/me/photo')
      .set('Cookie', cookie)
      .expect(204);

    expect((await me(cookie)).photoUrl).toBeNull();
  });

  it.each([
    [
      'an SVG',
      Buffer.from(
        '<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64"><rect width="64" height="64" fill="red"/></svg>',
      ),
      { filename: 'foto.svg', contentType: 'image/svg+xml' },
    ],
    ['a GIF', null, { filename: 'foto.gif', contentType: 'image/gif' }],
    [
      'a text named foto.png and typed image/png',
      Buffer.from('this is not an image'),
      { filename: 'foto.png', contentType: 'image/png' },
    ],
  ])(
    'CA-08: refuses %s with 422 invalid_image, and keeps the photo',
    async (_name, file, info) => {
      const body = file ?? (await solid(64, 64).gif().toBuffer());
      const { cookie, photoUrl } = await withPhoto();

      const res = await upload(cookie, body, info).expect(422);

      expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
      expect(res.body).toMatchObject(INVALID_IMAGE);
      expect((await me(cookie)).photoUrl).toBe(photoUrl);
      expect((await download(photoUrl)).status).toBe(200);
    },
  );

  it('CA-09: refuses a valid PNG of 2.5 MB with 422 invalid_image, and nothing changes', async () => {
    // Noise does not compress: the PNG is about as large as its pixels.
    const side = 960;
    const noise = Buffer.alloc(side * side * 3);
    for (let i = 0; i < noise.length; i++) noise[i] = Math.random() * 256;
    const large = await sharp(noise, {
      raw: { width: side, height: side, channels: 3 },
    })
      .png({ compressionLevel: 0 })
      .toBuffer();
    expect(large.length).toBeGreaterThan(2.5 * 1024 * 1024);
    expect((await sharp(large).metadata()).format).toBe('png');
    const { cookie, photoUrl } = await withPhoto();

    const res = await upload(cookie, large, {
      filename: 'large.png',
      contentType: 'image/png',
    }).expect(422);

    expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
    expect(res.body).toMatchObject(INVALID_IMAGE);
    expect((await me(cookie)).photoUrl).toBe(photoUrl);
    expect((await download(photoUrl)).status).toBe(200);
  });

  it('CA-10: answers 400 validation_error to a multipart without the image field', async () => {
    const { cookie } = await account();

    const res = await http()
      .put('/api/v1/users/me/photo')
      .set('Cookie', cookie)
      .field('name', 'Ana')
      .expect(400);

    expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
    expect(res.body).toMatchObject({
      type: '/problems/validation_error',
      status: 400,
      errors: [{ path: 'image', message: expect.any(String) }],
    });
  });

  it('CA-11: an account without its email verified neither uploads nor removes, and nothing reaches the bucket', async () => {
    const disk = app.get(Storage).disk('images');
    const put = vi.spyOn(disk, 'put');
    const remove = vi.spyOn(disk, 'delete');
    const { cookie } = await account({ verified: false });

    const uploaded = await upload(cookie, jpeg).expect(403);
    const removed = await http()
      .delete('/api/v1/users/me/photo')
      .set('Cookie', cookie)
      .expect(403);

    for (const res of [uploaded, removed]) {
      expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
      expect(res.body.type).toBe('/problems/email_unverified');
    }
    expect(put).not.toHaveBeenCalled();
    expect(remove).not.toHaveBeenCalled();
    expect((await me(cookie)).photoUrl).toBeNull();
  });

  it('CA-13: answers 503 storage_unavailable when the bucket does not answer, and keeps the photo', async () => {
    const { cookie, photoUrl } = await withPhoto();
    const put = vi.spyOn(disk(), 'put').mockRejectedValue(bucketDown('put'));

    const res = await upload(cookie, jpeg).expect(503);

    expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
    expect(res.body).toMatchObject({
      type: '/problems/storage_unavailable',
      title: 'Service Unavailable',
      status: 503,
      detail: 'The file storage is unavailable; try again later',
      instance: '/api/v1/users/me/photo',
    });
    expect(put).toHaveBeenCalledOnce();
    put.mockRestore();
    expect((await me(cookie)).photoUrl).toBe(photoUrl);
    expect((await download(photoUrl)).status).toBe(200);
  });

  it('CA-14: DELETE answers 204 with the bucket down, takes the photo away and logs the key of the file kept', async () => {
    const { cookie, photoUrl } = await withPhoto();
    vi.spyOn(disk(), 'delete').mockRejectedValue(bucketDown('delete'));

    await http()
      .delete('/api/v1/users/me/photo')
      .set('Cookie', cookie)
      .set('X-Request-Id', 'req-ca-14')
      .expect(204);

    expect((await me(cookie)).photoUrl).toBeNull();
    expect(await deleteWarning('req-ca-14', keyOf(photoUrl))).toMatchObject({
      level: 40,
      context: 'ImageStorageService',
    });
  });

  it('CA-15: a failure to delete the previous photo keeps the new one, and logs the key of the previous', async () => {
    const { cookie, photoUrl: previous } = await withPhoto();
    const remove = vi
      .spyOn(disk(), 'delete')
      .mockRejectedValue(bucketDown('delete'));

    const res = await upload(
      cookie,
      await solid(300, 300, BLUE).png().toBuffer(),
      { filename: 'other.png', contentType: 'image/png' },
    )
      .set('X-Request-Id', 'req-ca-15')
      .expect(200);
    remove.mockRestore();

    userResponseSchema.parse(res.body);
    expect(res.body.photoUrl).not.toBe(previous);
    expect((await me(cookie)).photoUrl).toBe(res.body.photoUrl);
    expect((await download(res.body.photoUrl)).status).toBe(200);
    expect(await deleteWarning('req-ca-15', keyOf(previous))).toMatchObject({
      level: 40,
    });
  });

  it('CA-16: when the database fails after the upload, answers 500, keeps the photo and deletes the new file', async () => {
    const { cookie, photoUrl } = await withPhoto();
    const put = vi.spyOn(disk(), 'put');
    vi.spyOn(app.get(UsersRepository), 'setPhotoKey').mockRejectedValue(
      new Error('connection terminated'),
    );

    const res = await upload(cookie, jpeg).expect(500);

    expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
    expect(put).toHaveBeenCalledOnce();
    const [key] = put.mock.calls[0]!;
    expect(key).not.toBe(keyOf(photoUrl));
    expect(await disk().exists(key)).toBe(false);
    vi.restoreAllMocks();
    expect((await me(cookie)).photoUrl).toBe(photoUrl);
    expect((await download(photoUrl)).status).toBe(200);
  });

  it('CA-17: two uploads at once both answer 200 and leave one file, the one of photoUrl', async () => {
    const { cookie } = await account();
    const png = await solid(300, 300, BLUE).png().toBuffer();
    const put = vi.spyOn(disk(), 'put');

    const responses = await Promise.all([
      upload(cookie, jpeg),
      upload(cookie, png, { filename: 'other.png', contentType: 'image/png' }),
    ]);

    expect(responses.map((res) => res.status)).toEqual([200, 200]);
    const keys = put.mock.calls.map(([key]) => key);
    expect(new Set(keys).size).toBe(2);
    const { photoUrl } = await me(cookie);
    const exists = await Promise.all(keys.map((key) => disk().exists(key)));
    expect(keys.filter((_, i) => exists[i])).toEqual([keyOf(photoUrl)]);
  });

  it('answers 400 to a body with more than a few text fields, before reading the rest', async () => {
    const { cookie } = await account();
    const req = http().put('/api/v1/users/me/photo').set('Cookie', cookie);
    for (let i = 0; i < 6; i++) req.field(`field${i}`, 'x');

    const res = await req.attach('image', jpeg, 'ana.jpg').expect(400);

    expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
    expect((await me(cookie)).photoUrl).toBeNull();
  });

  it('answers 401 without a session', async () => {
    const res = await http()
      .put('/api/v1/users/me/photo')
      .attach('image', jpeg, 'ana.jpg')
      .expect(401);

    expect(res.headers['content-type']).toMatch(PROBLEM_JSON);
    await http().delete('/api/v1/users/me/photo').expect(401);
  });
});
