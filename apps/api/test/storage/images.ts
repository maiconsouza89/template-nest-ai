import type { INestApplication } from '@nestjs/common';
import sharp from 'sharp';
import request from 'supertest';

export const RED = { r: 255, g: 0, b: 0 };
export const BLUE = { r: 0, g: 0, b: 255 };

/** An image of one color, `width` by `height`, to encode as wanted. */
export const solid = (
  width: number,
  height: number,
  background: typeof RED = RED,
) => sharp({ create: { width, height, channels: 3, background } });

/** A PNG whose left half is red and right half blue. */
export async function halves(width: number, height: number): Promise<Buffer> {
  const right = await solid(width / 2, height, BLUE)
    .png()
    .toBuffer();
  return solid(width, height)
    .composite([{ input: right, left: width / 2, top: 0 }])
    .png()
    .toBuffer();
}

/** What the pixel at `x`, `y` of an image shows, lossy compression aside. */
export async function colorAt(image: Buffer, x: number, y: number) {
  const { data, info } = await sharp(image)
    .ensureAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const at = (y * info.width + x) * 4;
  const [r, g, b, a] = data.subarray(at, at + 4);
  if (a < 16) return 'transparent';
  if (a < 240) return 'translucent';
  if (r > 230 && g < 25 && b < 25) return 'red';
  if (b > 230 && r < 25 && g < 25) return 'blue';
  return `rgb(${r}, ${g}, ${b})`;
}

/**
 * Sends a photo for the account of `cookie` through `PUT /users/me/photo`
 * and resolves with its `photoUrl`.
 */
export async function uploadPhoto(
  app: INestApplication,
  cookie: string,
): Promise<string> {
  const photo = await solid(64, 64).jpeg().toBuffer();
  const res = await request(app.getHttpServer())
    .put('/api/v1/users/me/photo')
    .set('Cookie', cookie)
    .attach('image', photo, 'photo.jpg')
    .expect(200);
  return (res.body as { photoUrl: string }).photoUrl;
}

/**
 * Sends a logo for the organization through
 * `PUT /organizations/:organizationId/logo` and resolves with its `logoUrl`.
 */
export async function uploadLogo(
  app: INestApplication,
  cookie: string,
  organizationId: string,
): Promise<string> {
  const logo = await solid(64, 64).png().toBuffer();
  const res = await request(app.getHttpServer())
    .put(`/api/v1/organizations/${organizationId}/logo`)
    .set('Cookie', cookie)
    .attach('image', logo, 'logo.png')
    .expect(200);
  return (res.body as { logoUrl: string }).logoUrl;
}

/** Downloads a URL of the bucket the way a browser does: without the session. */
export async function download(url: string) {
  const res = await fetch(url);
  return {
    status: res.status,
    contentType: res.headers.get('content-type'),
    cacheControl: res.headers.get('cache-control'),
    body: Buffer.from(await res.arrayBuffer()),
  };
}
