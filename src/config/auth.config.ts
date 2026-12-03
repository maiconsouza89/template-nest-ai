import type { Duration } from '@nestjs/authentication';
import { registerAs } from '@nestjs/config';
import { loadEnv } from './env.schema.js';

// An access token cannot be revoked before it expires, so it is short.
const ACCESS_TOKEN_TTL: Duration = '15m';
// Each exchange of a refresh token starts this count again...
const REFRESH_TOKEN_TTL: Duration = '30d';
// ...until this long after the sign-in: then the user signs in again.
const REFRESH_TOKEN_FAMILY_TTL: Duration = '90d';
const EMAIL_VERIFICATION_TTL_HOURS = 24;
const PASSWORD_RESET_TTL_HOURS = 1;

/** Inject with `@Inject(authConfig.KEY) config: ConfigType<typeof authConfig>`. */
export const authConfig = registerAs('auth', () => {
  const env = loadEnv();
  return {
    jwtSecret: env.JWT_SECRET,
    accessTokenTtl: ACCESS_TOKEN_TTL,
    refreshTokenTtl: REFRESH_TOKEN_TTL,
    refreshTokenFamilyTtl: REFRESH_TOKEN_FAMILY_TTL,
    emailVerificationUrl: env.EMAIL_VERIFICATION_URL,
    emailVerificationTtlHours: EMAIL_VERIFICATION_TTL_HOURS,
    passwordResetUrl: env.PASSWORD_RESET_URL,
    passwordResetTtlHours: PASSWORD_RESET_TTL_HOURS,
  };
});
