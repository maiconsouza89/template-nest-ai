/** The types of image the browser takes to crop, as the API: JPEG, PNG and WebP. */
export const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

/** The largest file the browser takes to crop: 10 MB. */
export const MAX_IMAGE_BYTES = 10 * 1024 * 1024;

/** The note under the buttons, and the error of a file refused. */
export const IMAGE_NOTE = 'JPEG, PNG ou WebP, até 10 MB.';
export const IMAGE_REFUSED = 'Use uma imagem JPEG, PNG ou WebP de até 10 MB.';

/**
 * Whether the browser takes `file` to crop: a JPEG, PNG or WebP of up to
 * 10 MB, by the type the browser gives it. Not the guarantee: the API
 * checks the bytes of what is sent.
 */
export const isAcceptedImage = ({ type, size }: Pick<Blob, 'type' | 'size'>) =>
  (IMAGE_TYPES as readonly string[]).includes(type) && size <= MAX_IMAGE_BYTES;
