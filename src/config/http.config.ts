import { type ConfigType, registerAs } from '@nestjs/config';
import { readEnv } from './env.schema.js';

/** Inject with `@Inject(httpConfig.KEY) config: ConfigType<typeof httpConfig>`. */
export const httpConfig = registerAs('http', () => {
  const env = readEnv();
  return {
    corsOrigins: env.CORS_ORIGINS,
    openapiEnabled: env.OPENAPI_ENABLED ?? env.NODE_ENV !== 'production',
    trustProxy: env.TRUST_PROXY,
    keepAliveTimeoutMs: env.KEEP_ALIVE_TIMEOUT_MS,
  };
});

export type HttpConfig = ConfigType<typeof httpConfig>;
