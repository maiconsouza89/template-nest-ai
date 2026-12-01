import type { Duration } from '@nestjs/authentication';
import { registerAs } from '@nestjs/config';
import { readEnv, REFRESH_TOKEN_FAMILY_TTL_DAYS } from './env.schema.js';

/** How long an email verification link works. */
const EMAIL_VERIFICATION_TTL_HOURS = 24;
/** How long a password reset link works. */
const PASSWORD_RESET_TTL_HOURS = 1;

/** Inject with `@Inject(authConfig.KEY) config: ConfigType<typeof authConfig>`. */
export const authConfig = registerAs('auth', () => {
  const env = readEnv();
  return {
    jwtSecret: env.JWT_SECRET,
    // The schema only lets durations through.
    accessTokenTtl: env.ACCESS_TOKEN_TTL as Duration,
    refreshTokenTtl: env.REFRESH_TOKEN_TTL as Duration,
    refreshTokenFamilyTtl: `${REFRESH_TOKEN_FAMILY_TTL_DAYS}d` as Duration,
    emailVerificationUrl: env.EMAIL_VERIFICATION_URL,
    emailVerificationTtlHours: EMAIL_VERIFICATION_TTL_HOURS,
    passwordResetUrl: env.PASSWORD_RESET_URL,
    passwordResetTtlHours: PASSWORD_RESET_TTL_HOURS,
  };
});
