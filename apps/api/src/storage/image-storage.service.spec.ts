import { InMemoryDisk } from '@nestjs/storage';
import sharp from 'sharp';
import { ImageStorageService } from './image-storage.service.js';
import { InvalidImageError } from './storage.errors.js';

const PUBLIC_URL = 'https://cdn.example.com/images';

describe('ImageStorageService', () => {
  const disk = new InMemoryDisk({ publicUrl: PUBLIC_URL });
  const images = new ImageStorageService(disk);
  let png: Buffer;

  beforeAll(async () => {
    png = await sharp({
      create: { width: 300, height: 300, channels: 3, background: '#0a0' },
    })
      .png()
      .toBuffer();
  });

  beforeEach(async () => {
    disk.clear();
    await disk.put('photos/old.webp', 'old');
  });

  describe('replace', () => {
    it('stores the processed image under a new key, saves it, then deletes the previous file', async () => {
      const saveKey = vi.fn(async (key: string | null) => {
        // The new file is there before the key is saved, and the old one too.
        expect(disk.keys()).toHaveLength(2);
        expect(disk.keys()).toEqual(
          expect.arrayContaining([key, 'photos/old.webp']),
        );
        return { previousKey: 'photos/old.webp', saved: 'row' };
      });

      await expect(images.replace('photo', png, saveKey)).resolves.toBe('row');

      const [key] = saveKey.mock.calls[0];
      expect(key).toMatch(/^photos\/[0-9a-f-]{36}\.webp$/);
      expect(disk.keys()).toEqual([key]);
      const stored = await disk.stat(key!);
      expect(stored).toMatchObject({
        contentType: 'image/webp',
        cacheControl: 'public, max-age=31536000, immutable',
      });
      const metadata = await sharp(await disk.getBuffer(key!)).metadata();
      expect(metadata).toMatchObject({ format: 'webp', width: 256 });
    });

    it('keeps logos under logos/', async () => {
      const saveKey = vi.fn(async (_key: string | null) => ({
        previousKey: null,
        saved: null,
      }));

      await images.replace('logo', png, saveKey);

      expect(saveKey.mock.calls[0][0]).toMatch(/^logos\/[0-9a-f-]{36}\.webp$/);
    });

    it('a new key on every upload', async () => {
      const keys: (string | null)[] = [];
      const saveKey = async (key: string | null) => {
        keys.push(key);
        return { previousKey: null, saved: null };
      };

      await images.replace('photo', png, saveKey);
      await images.replace('photo', png, saveKey);

      expect(new Set(keys).size).toBe(2);
    });

    it('deletes the new file and rethrows when saving the key fails', async () => {
      const failure = new Error('database down');

      await expect(
        images.replace('photo', png, () => Promise.reject(failure)),
      ).rejects.toBe(failure);
      expect(disk.keys()).toEqual(['photos/old.webp']);
    });

    it('stores and saves nothing for an invalid image', async () => {
      const saveKey = vi.fn();

      await expect(
        images.replace('photo', Buffer.from('text'), saveKey),
      ).rejects.toThrow(InvalidImageError);
      expect(saveKey).not.toHaveBeenCalled();
      expect(disk.keys()).toEqual(['photos/old.webp']);
    });
  });

  describe('remove', () => {
    it('saves no key, then deletes the previous file', async () => {
      const saveKey = vi.fn(async () => ({
        previousKey: 'photos/old.webp',
        saved: 'row',
      }));

      await expect(images.remove(saveKey)).resolves.toBe('row');

      expect(saveKey).toHaveBeenCalledWith(null);
      expect(disk.keys()).toEqual([]);
    });

    it('deletes nothing when there was no image', async () => {
      await images.remove(async () => ({ previousKey: null, saved: null }));

      expect(disk.keys()).toEqual(['photos/old.webp']);
    });
  });

  describe('url', () => {
    it('is the public URL of the key', () => {
      expect(images.url('photos/a.webp')).toBe(`${PUBLIC_URL}/photos/a.webp`);
    });

    it('is null without a key', () => {
      expect(images.url(null)).toBeNull();
    });
  });
});
