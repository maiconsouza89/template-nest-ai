import {
  ServiceUnavailableException,
  UnprocessableEntityException,
} from '@nestjs/common';

/** Not a JPEG, PNG or WebP by its bytes, unreadable, or larger than allowed. */
export class InvalidImageError extends UnprocessableEntityException {
  constructor(cause?: unknown) {
    super('The image must be a JPEG, PNG or WebP file of up to 2 MB', {
      errorCode: 'invalid_image',
      cause,
    });
  }
}

/** The bucket did not store the file: nothing changed. Try again. */
export class StorageUnavailableError extends ServiceUnavailableException {
  constructor(cause: unknown) {
    super('The file storage is unavailable; try again later', {
      errorCode: 'storage_unavailable',
      cause,
    });
  }
}
