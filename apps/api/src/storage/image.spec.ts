import sharp from 'sharp';
import { colorAt, halves, solid } from '../../test/storage/images.js';
import { processImage } from './image.js';
import { InvalidImageError } from './storage.errors.js';

const square = (format: 'jpeg' | 'png' | 'webp') =>
  solid(512, 512).toFormat(format).toBuffer();

describe('processImage', () => {
  it.each(['jpeg', 'png', 'webp'] as const)(
    'turns a %s into a WebP of 256×256',
    async (format) => {
      const output = await processImage(await square(format), 'photo');

      expect(await sharp(output).metadata()).toMatchObject({
        format: 'webp',
        width: 256,
        height: 256,
      });
    },
  );

  it.each([
    [
      'an SVG',
      Buffer.from(
        '<svg xmlns="http://www.w3.org/2000/svg" width="10" height="10"><rect width="10" height="10"/></svg>',
      ),
    ],
    ['text', Buffer.from('not an image at all')],
  ])('refuses %s', async (_name, input) => {
    await expect(processImage(input, 'photo')).rejects.toThrow(
      InvalidImageError,
    );
  });

  it('refuses a GIF', async () => {
    const gif = await solid(4, 4).gif().toBuffer();

    await expect(processImage(gif, 'photo')).rejects.toThrow(InvalidImageError);
  });

  it('cuts a photo that is not square in the center, to cover the square', async () => {
    const wide = await halves(800, 400);

    const output = await processImage(wide, 'photo');

    expect((await sharp(output).metadata()).hasAlpha).toBe(false);
    expect(await colorAt(output, 0, 128)).toBe('red');
    expect(await colorAt(output, 120, 128)).toBe('red');
    expect(await colorAt(output, 136, 128)).toBe('blue');
    expect(await colorAt(output, 255, 128)).toBe('blue');
  });

  it('fits a logo that is not square whole, on a transparent background', async () => {
    const wide = await halves(800, 400);

    const output = await processImage(wide, 'logo');

    expect((await sharp(output).metadata()).hasAlpha).toBe(true);
    // Above and below the logo, transparent; in the middle, both halves.
    expect(await colorAt(output, 128, 10)).toBe('transparent');
    expect(await colorAt(output, 128, 245)).toBe('transparent');
    expect(await colorAt(output, 10, 128)).toBe('red');
    expect(await colorAt(output, 245, 128)).toBe('blue');
  });

  it('keeps the transparency of a PNG', async () => {
    const clear = await sharp({
      create: {
        width: 64,
        height: 64,
        channels: 4,
        background: { r: 0, g: 0, b: 0, alpha: 0 },
      },
    })
      .png()
      .toBuffer();

    expect(await colorAt(await processImage(clear, 'photo'), 0, 0)).toBe(
      'transparent',
    );
  });

  it('drops EXIF, XMP and the ICC profile', async () => {
    const tagged = await sharp(await square('jpeg'))
      .withExif({ IFD0: { Make: 'Camera', Copyright: 'Ana' } })
      .withXmp(
        '<x:xmpmeta xmlns:x="adobe:ns:meta/"><rdf:RDF xmlns:rdf="http://www.w3.org/1999/02/22-rdf-syntax-ns#"/></x:xmpmeta>',
      )
      .withIccProfile('p3')
      .jpeg()
      .toBuffer();
    const before = await sharp(tagged).metadata();
    expect([!!before.exif, !!before.xmp, !!before.icc]).toEqual([
      true,
      true,
      true,
    ]);

    const metadata = await sharp(
      await processImage(tagged, 'photo'),
    ).metadata();

    expect(metadata.exif).toBeUndefined();
    expect(metadata.xmp).toBeUndefined();
    expect(metadata.icc).toBeUndefined();
  });

  it('applies the orientation of the EXIF before dropping it', async () => {
    // Stored 400×200, left red and right blue; orientation 6 shows it turned
    // 90° clockwise: red on top, blue at the bottom.
    const turned = await sharp(await halves(400, 200))
      .withMetadata({ orientation: 6 })
      .jpeg()
      .toBuffer();

    const output = await processImage(turned, 'logo');

    expect(await colorAt(output, 128, 20)).toBe('red');
    expect(await colorAt(output, 128, 235)).toBe('blue');
  });
});
