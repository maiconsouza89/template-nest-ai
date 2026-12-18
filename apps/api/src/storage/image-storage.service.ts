import { randomUUID } from 'node:crypto';
import { Injectable, Logger } from '@nestjs/common';
import { InjectDisk, StorageDisk, StorageServiceError } from '@nestjs/storage';
import { type ImageKind, processImage } from './image.js';
import { StorageUnavailableError } from './storage.errors.js';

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
 * A file the bucket fails to delete is logged with its key and left behind:
 * the change holds.
 */
@Injectable()
export class ImageStorageService {
  private readonly logger = new Logger(ImageStorageService.name);

  constructor(@InjectDisk(IMAGES_DISK) private readonly disk: StorageDisk) {}

  /**
   * Stores `image`, processed by the rule of `kind`, under a new key; saves
   * that key; then deletes the file of the previous one. When the bucket does
   * not store it, rejects with `StorageUnavailableError` and saves nothing.
   * When saving fails, the new file is deleted and the error rethrown.
   */
  async replace<T>(
    kind: ImageKind,
    image: Buffer,
    saveKey: SaveImageKey<T>,
  ): Promise<T> {
    const processed = await processImage(image, kind);
    const key = `${FOLDER[kind]}/${randomUUID()}.webp`;
    try {
      await this.disk.put(key, processed, {
        contentType: 'image/webp',
        cacheControl: CACHE_CONTROL,
      });
    } catch (error) {
      if (error instanceof StorageServiceError) {
        throw new StorageUnavailableError(error);
      }
      throw error;
    }
    let saved: SavedImageKey<T>;
    try {
      saved = await saveKey(key);
    } catch (error) {
      await this.deleteFile(key);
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

  /**
   * Deletes the files of keys no row holds anymore, as those of a deleted
   * account or organization; skips `null`. Call it after the commit that
   * dropped them. Never rejects: a file the bucket keeps is logged with its
   * key, and the others still go.
   */
  async discard(keys: readonly (string | null)[]): Promise<void> {
    // At once: a bucket that does not answer costs the wait of one file.
    await Promise.all(keys.map((key) => this.deleteFile(key)));
  }

  /** The public URL of the image at `key`; `null` without one. */
  readonly url = (key: string | null): string | null =>
    key === null ? null : this.disk.url(key);

  // Never rejects: the database already holds the change.
  private async deleteFile(key: string | null): Promise<void> {
    if (key === null) return;
    try {
      await this.disk.delete(key);
    } catch (error) {
      this.logger.warn({ err: error, key }, 'Could not delete a stored file');
    }
  }
}
