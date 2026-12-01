import type { Duration } from '@nestjs/authentication';
import { registerAs } from '@nestjs/config';
import { readEnv } from './env.schema.js';

/** Inject with `@Inject(authConfig.KEY) config: ConfigType<typeof authConfig>`. */
export const authConfig = registerAs('auth', () => {
  const env = readEnv();
  return {
    jwtSecret: env.JWT_SECRET,
    // The schema only lets a duration through.
    accessTokenTtl: env.ACCESS_TOKEN_TTL as Duration,
  };
});
