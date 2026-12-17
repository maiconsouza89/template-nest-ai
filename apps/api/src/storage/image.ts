import sharp, { type FormatEnum, type ResizeOptions } from 'sharp';
import { InvalidImageError } from './storage.errors.js';

/** What an image is: an account photo, or an organization logo. */
export type ImageKind = 'photo' | 'logo';

/** The side, in pixels, of every stored image. */
const IMAGE_SIZE = 256;

// Told by the bytes, never by the file name or the declared type. SVG and GIF
// are refused on purpose: an SVG can carry script, a GIF animation.
const ACCEPTED_FORMATS = new Set<keyof FormatEnum>(['jpeg', 'png', 'webp']);

// A 2 MB file can still decode into gigabytes (a PNG of one color compresses
// almost to nothing). 25 megapixels holds the photo of a 24 MP camera and
// costs at most ~100 MB of memory to decode.
const MAX_INPUT_PIXELS = 25_000_000;

// A photo covers the square, cut in the center; a logo fits whole, centered,
// on a transparent background.
const FIT = {
  photo: { fit: 'cover' },
  logo: { fit: 'contain', background: { r: 0, g: 0, b: 0, alpha: 0 } },
} as const satisfies Record<ImageKind, ResizeOptions>;

/**
 * The image as stored: a WebP of 256×256, in sRGB, without the metadata of
 * the original (EXIF, GPS location, XMP, ICC profile); the transparency of a
 * PNG or WebP is kept. Throws `InvalidImageError` for a file that is not a
 * JPEG, PNG or WebP, or that cannot be decoded.
 */
export async function processImage(
  input: Buffer,
  kind: ImageKind,
): Promise<Buffer> {
  try {
    const image = sharp(input, {
      limitInputPixels: MAX_INPUT_PIXELS,
      // The camera's rotation is applied before the EXIF that holds it goes.
      autoOrient: true,
    });
    const { format } = await image.metadata();
    if (!ACCEPTED_FORMATS.has(format)) throw new InvalidImageError();
    // Without `keepMetadata()`, sharp writes no metadata.
    return await image
      .resize(IMAGE_SIZE, IMAGE_SIZE, FIT[kind])
      .webp()
      .toBuffer();
  } catch (error) {
    if (error instanceof InvalidImageError) throw error;
    // sharp throws for bytes that are no image, or a broken or huge one.
    throw new InvalidImageError(error);
  }
}
