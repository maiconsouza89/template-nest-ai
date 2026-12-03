import { type ConfigType, registerAs } from '@nestjs/config';
import { loadEnv } from './env.schema.js';

/** Inject with `@Inject(httpConfig.KEY) config: ConfigType<typeof httpConfig>`. */
export const httpConfig = registerAs('http', () => {
  const env = loadEnv();
  return {
    corsOrigins: env.CORS_ORIGINS,
    openapiEnabled: env.OPENAPI_ENABLED ?? env.NODE_ENV !== 'production',
    trustProxy: env.TRUST_PROXY,
  };
});

export type HttpConfig = ConfigType<typeof httpConfig>;
