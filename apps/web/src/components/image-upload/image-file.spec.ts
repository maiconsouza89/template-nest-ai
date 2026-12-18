import { isAcceptedImage, MAX_IMAGE_BYTES } from './image-file';

describe('isAcceptedImage', () => {
  it.each(['image/jpeg', 'image/png', 'image/webp'])('takes a %s', (type) => {
    expect(isAcceptedImage({ type, size: 1024 })).toBe(true);
  });

  it.each(['image/gif', 'image/svg+xml', 'image/heic', 'text/plain', ''])(
    'refuses a file of type "%s"',
    (type) => {
      expect(isAcceptedImage({ type, size: 1024 })).toBe(false);
    },
  );

  it('takes 10 MB, and refuses one byte more', () => {
    expect(MAX_IMAGE_BYTES).toBe(10 * 1024 * 1024);
    expect(isAcceptedImage({ type: 'image/jpeg', size: MAX_IMAGE_BYTES })).toBe(
      true,
    );
    expect(
      isAcceptedImage({ type: 'image/jpeg', size: MAX_IMAGE_BYTES + 1 }),
    ).toBe(false);
  });
});
