import { type ConfigType, registerAs } from '@nestjs/config';
import { loadEnv } from './env.schema.js';

/** Inject with `@Inject(storageConfig.KEY) config: ConfigType<typeof storageConfig>`. */
export const storageConfig = registerAs('storage', () => {
  const env = loadEnv();
  return {
    endpoint: env.S3_ENDPOINT,
    region: env.S3_REGION,
    bucket: env.S3_BUCKET,
    // Without a trailing slash: an image is at `<publicUrl>/<key>`.
    publicUrl: env.S3_PUBLIC_URL.replace(/\/+$/, ''),
    forcePathStyle: env.S3_FORCE_PATH_STYLE,
    accessKeyId: env.S3_ACCESS_KEY_ID,
    secretAccessKey: env.S3_SECRET_ACCESS_KEY,
  };
});

export type StorageConfig = ConfigType<typeof storageConfig>;
