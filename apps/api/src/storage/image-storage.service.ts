import { randomUUID } from 'node:crypto';
import { Injectable } from '@nestjs/common';
import { InjectDisk, StorageDisk } from '@nestjs/storage';
import { type ImageKind, processImage } from './image.js';

/** The disk of the images, registered by `StorageModule`. */
export const IMAGES_DISK = 'images';

// A key is never reused (a new UUID per upload), so a browser or a CDN may
// keep a copy forever.
const CACHE_CONTROL = 'public, max-age=31536000, immutable';

const FOLDER: Record<ImageKind, string> = { photo: 'photos', logo: 'logos' };

/** What the owner of an image returns once it has written the new key. */
export interface SavedImageKey<T> {
  /** The key the row held before, whose file is then deleted. */
  previousKey: string | null;
  /** What the caller gets back, as the updated row. */
  saved: T;
}

/**
 * Writes the key of an image (`null` to remove it) in the row of its owner,
 * in a transaction of its own, and returns the key that was there. Touches
 * only the database: the bucket is called before and after it.
 */
export type SaveImageKey<T> = (key: string | null) => Promise<SavedImageKey<T>>;

/**
 * The images in the bucket: the account photo and the organization logo. The
 * feature that owns an image keeps its key in a column and saves it through a
 * `SaveImageKey`; the file of the previous key goes only after that commit.
 */
@Injectable()
export class ImageStorageService {
  constructor(@InjectDisk(IMAGES_DISK) private readonly disk: StorageDisk) {}

  /**
   * Stores `image`, processed by the rule of `kind`, under a new key; saves
   * that key; then deletes the file of the previous one. When saving fails,
   * the new file is deleted and the error rethrown.
   */
  async replace<T>(
    kind: ImageKind,
    image: Buffer,
    saveKey: SaveImageKey<T>,
  ): Promise<T> {
    const processed = await processImage(image, kind);
    const key = `${FOLDER[kind]}/${randomUUID()}.webp`;
    await this.disk.put(key, processed, {
      contentType: 'image/webp',
      cacheControl: CACHE_CONTROL,
    });
    let saved: SavedImageKey<T>;
    try {
      saved = await saveKey(key);
    } catch (error) {
      await this.disk.delete(key);
      throw error;
    }
    await this.deleteFile(saved.previousKey);
    return saved.saved;
  }

  /** Saves no key, then deletes the file of the previous one, if any. */
  async remove<T>(saveKey: SaveImageKey<T>): Promise<T> {
    const { previousKey, saved } = await saveKey(null);
    await this.deleteFile(previousKey);
    return saved;
  }

  /** The public URL of the image at `key`; `null` without one. */
  readonly url = (key: string | null): string | null =>
    key === null ? null : this.disk.url(key);

  private async deleteFile(key: string | null): Promise<void> {
    if (key !== null) await this.disk.delete(key);
  }
}
