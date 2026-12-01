import type { Duration } from '@nestjs/authentication';
import { registerAs } from '@nestjs/config';
import { readEnv, REFRESH_TOKEN_FAMILY_TTL_DAYS } from './env.schema.js';

/** Inject with `@Inject(authConfig.KEY) config: ConfigType<typeof authConfig>`. */
export const authConfig = registerAs('auth', () => {
  const env = readEnv();
  return {
    jwtSecret: env.JWT_SECRET,
    // The schema only lets durations through.
    accessTokenTtl: env.ACCESS_TOKEN_TTL as Duration,
    refreshTokenTtl: env.REFRESH_TOKEN_TTL as Duration,
    refreshTokenFamilyTtl: `${REFRESH_TOKEN_FAMILY_TTL_DAYS}d` as Duration,
  };
});
