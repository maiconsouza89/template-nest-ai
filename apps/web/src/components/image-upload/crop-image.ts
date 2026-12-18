import type { Area } from 'react-easy-crop';

/** The side of the square sent to the API: it stores 256×256. */
const SIDE = 512;

/** The image of `src`, loaded. */
const loadImage = (src: string) =>
  new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('The image did not load.'));
    image.src = src;
  });

/**
 * The square of `area`, in the pixels of the image of `src`, as a WebP of
 * 512×512, or a PNG where the browser makes no WebP, as Safari. Out of the
 * image, as the frame of a logo shows, it is transparent: the browser draws
 * only what the image has.
 */
export async function cropImage(src: string, area: Area): Promise<Blob> {
  const image = await loadImage(src);
  const canvas = document.createElement('canvas');
  canvas.width = SIDE;
  canvas.height = SIDE;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('No canvas.');
  context.imageSmoothingQuality = 'high';
  context.drawImage(
    image,
    area.x,
    area.y,
    area.width,
    area.height,
    0,
    0,
    SIDE,
    SIDE,
  );
  return new Promise((resolve, reject) =>
    // Without WebP, `toBlob` gives a PNG: the API takes both.
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error('No image.'))),
      'image/webp',
      0.9,
    ),
  );
}
