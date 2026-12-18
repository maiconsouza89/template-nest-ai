import { Logger } from '@nestjs/common';
import { InMemoryDisk, StorageServiceError } from '@nestjs/storage';
import sharp from 'sharp';
import { bucketDown } from '../../test/storage/bucket-down.js';
import {
  ImageStorageService,
  type SaveImageKey,
} from './image-storage.service.js';
import {
  InvalidImageError,
  StorageUnavailableError,
} from './storage.errors.js';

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

  afterEach(() => {
    vi.restoreAllMocks();
  });

  // The warning of a file the bucket kept, without writing it.
  const spyWarn = () =>
    vi.spyOn(Logger.prototype, 'warn').mockImplementation(() => {});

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

    it('answers storage unavailable, and saves nothing, when the bucket does not store', async () => {
      const failure = bucketDown('put');
      vi.spyOn(disk, 'put').mockRejectedValue(failure);
      const saveKey = vi.fn();

      const replacing = images.replace('photo', png, saveKey);

      await expect(replacing).rejects.toThrow(StorageUnavailableError);
      await expect(replacing).rejects.toMatchObject({ cause: failure });
      expect(saveKey).not.toHaveBeenCalled();
    });

    it('rethrows the error of saving, and logs the new key, when deleting the new file fails too', async () => {
      const failure = new Error('database down');
      vi.spyOn(disk, 'delete').mockRejectedValue(bucketDown('delete'));
      const warn = spyWarn();
      const saveKey = vi.fn((_key: string | null) => Promise.reject(failure));

      await expect(images.replace('photo', png, saveKey)).rejects.toBe(failure);

      expect(warn).toHaveBeenCalledWith(
        {
          err: expect.any(StorageServiceError),
          key: saveKey.mock.calls[0]![0],
        },
        'Could not delete a stored file',
      );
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

  // Both delete the file of the previous key once the new one is saved.
  it.each([
    [
      'replace',
      (save: SaveImageKey<string>) => images.replace('photo', png, save),
    ],
    ['remove', (save: SaveImageKey<string>) => images.remove(save)],
  ])(
    '%s logs the key of the previous file, and resolves, when deleting it fails',
    async (_method, run) => {
      vi.spyOn(disk, 'delete').mockRejectedValue(bucketDown('delete'));
      const warn = spyWarn();

      await expect(
        run(async () => ({ previousKey: 'photos/old.webp', saved: 'row' })),
      ).resolves.toBe('row');

      expect(warn).toHaveBeenCalledOnce();
      expect(warn).toHaveBeenCalledWith(
        { err: expect.any(StorageServiceError), key: 'photos/old.webp' },
        'Could not delete a stored file',
      );
    },
  );

  describe('discard', () => {
    it('deletes the file of each key, and skips null', async () => {
      await disk.put('logos/a.webp', 'a');
      await disk.put('logos/kept.webp', 'kept');

      await images.discard(['photos/old.webp', null, 'logos/a.webp']);

      expect(disk.keys()).toEqual(['logos/kept.webp']);
    });

    it('logs the key of a file it could not delete, deletes the others and resolves', async () => {
      await disk.put('logos/a.webp', 'a');
      const remove = disk.delete.bind(disk);
      vi.spyOn(disk, 'delete').mockImplementation((key) =>
        key === 'photos/old.webp'
          ? Promise.reject(bucketDown('delete'))
          : remove(key),
      );
      const warn = spyWarn();

      await expect(
        images.discard(['photos/old.webp', 'logos/a.webp']),
      ).resolves.toBeUndefined();

      expect(disk.keys()).toEqual(['photos/old.webp']);
      expect(warn).toHaveBeenCalledOnce();
      expect(warn).toHaveBeenCalledWith(
        { err: expect.any(StorageServiceError), key: 'photos/old.webp' },
        'Could not delete a stored file',
      );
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
