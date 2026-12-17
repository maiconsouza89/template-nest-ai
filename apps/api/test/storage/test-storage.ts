import { inject } from 'vitest';
import type { StorageConfig } from '../../src/config/storage.config.js';

/** The bucket and the credentials of the container of the tests. */
export const TEST_BUCKET = 'test-images';
export const TEST_ACCESS_KEY = 'rustfs-test';
export const TEST_SECRET_KEY = 'rustfs-test-secret';

/**
 * The `storage` namespace pointed at the RustFS container of the test run
 * (`rustfs-container.global-setup.ts`), in place of `S3_*`.
 */
export function testStorageConfig(): StorageConfig {
  const endpoint = inject('s3Endpoint');
  return {
    endpoint,
    region: 'us-east-1',
    bucket: TEST_BUCKET,
    publicUrl: `${endpoint}/${TEST_BUCKET}`,
    forcePathStyle: true,
    accessKeyId: TEST_ACCESS_KEY,
    secretAccessKey: TEST_SECRET_KEY,
  };
}
