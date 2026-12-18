import {
  applyDecorators,
  type CallHandler,
  createParamDecorator,
  type ExecutionContext,
  Injectable,
  PayloadTooLargeException,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-node';
import {
  ApiBody,
  ApiConsumes,
  ApiServiceUnavailableResponse,
} from '@nestjs/swagger';
import type { Observable } from 'rxjs';
import { PROBLEM_DETAILS_CONTENT } from '../http/openapi.js';
import { ValidationException } from '../http/validation.pipe.js';
import { InvalidImageError } from './storage.errors.js';

/** The multipart field that carries the image. */
const IMAGE_FIELD = 'image';

/** The largest image a route takes. */
const MAX_IMAGE_BYTES = 2 * 1024 * 1024;

// The two upload routes, the photo and the logo, share one counter per
// account: the key leaves out the route, which the default key holds.
export const IMAGE_UPLOAD_RATE_LIMIT = {
  default: {
    limit: 10,
    ttl: 60_000,
    generateKey: (_context: ExecutionContext, tracker: string) =>
      `image-upload:${tracker}`,
  },
};

// In memory, multer's default storage: the file is processed before anything
// is stored, and only the result goes to the bucket (`ImageStorageService`).
// The limits bound the memory a request takes: one file of up to 2 MB, and
// a few small text fields, which the route ignores.
const MulterImageInterceptor = FileInterceptor(IMAGE_FIELD, {
  limits: {
    fileSize: MAX_IMAGE_BYTES,
    files: 1,
    fields: 5,
    fieldSize: 1024,
    parts: 6,
  },
});

// A file over the limit is an invalid image (422), like any other the route
// refuses, rather than multer's 413.
@Injectable()
class ImageUploadInterceptor extends MulterImageInterceptor {
  override async intercept(
    context: ExecutionContext,
    next: CallHandler,
  ): Promise<Observable<unknown>> {
    try {
      return await super.intercept(context, next);
    } catch (error) {
      if (error instanceof PayloadTooLargeException) {
        throw new InvalidImageError(error);
      }
      throw error;
    }
  }
}

/**
 * A route that takes an image in the `image` field of a
 * `multipart/form-data` body, of up to 2 MB, and stores it in the bucket. Read
 * it with `@UploadedImage()`. Documents the 503 `storage_unavailable` of a
 * bucket that does not answer.
 */
export const ImageUpload = () =>
  applyDecorators(
    UseInterceptors(ImageUploadInterceptor),
    ApiConsumes('multipart/form-data'),
    ApiBody({
      required: true,
      schema: {
        type: 'object',
        required: [IMAGE_FIELD],
        properties: {
          [IMAGE_FIELD]: {
            type: 'string',
            format: 'binary',
            description:
              'A JPEG, PNG or WebP of up to 2 MB, told by its bytes. Stored as a WebP of 256×256, without metadata.',
          },
        },
      },
    }),
    ApiServiceUnavailableResponse({
      description:
        '`storage_unavailable`: the bucket did not store the image, and nothing changed. Try again later.',
      content: PROBLEM_DETAILS_CONTENT,
    }),
  );

/**
 * The bytes of the image of an `@ImageUpload()` route. Without the field, the
 * request is invalid (400 `validation_error`).
 */
export const UploadedImage = createParamDecorator(
  (_data: unknown, context: ExecutionContext): Buffer => {
    const { file } = context
      .switchToHttp()
      .getRequest<{ file?: { buffer: Buffer } }>();
    if (!file) {
      throw new ValidationException([
        { path: IMAGE_FIELD, message: 'An image file is required.' },
      ]);
    }
    return file.buffer;
  },
);
