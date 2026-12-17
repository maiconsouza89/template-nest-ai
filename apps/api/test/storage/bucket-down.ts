import { StorageServiceError } from '@nestjs/storage';

/** A bucket that does not answer `operation`, as `@nestjs/storage` reports it. */
export const bucketDown = (operation: string) =>
  new StorageServiceError({
    operation,
    code: 'NetworkError',
    message: 'connect ECONNREFUSED 127.0.0.1:9000',
  });
