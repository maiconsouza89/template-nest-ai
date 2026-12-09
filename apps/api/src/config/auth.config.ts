import type { Duration } from '@nestjs/authentication';
import { registerAs } from '@nestjs/config';
import { loadEnv } from './env.schema.js';

/**
 * The session cookie: `HttpOnly`, `Secure`, `SameSite=Lax`, `Path=/`. The
 * web sends it back by this name, and the OpenAPI document declares it.
 */
export const SESSION_COOKIE_NAME = '__Host-sid';
// The defaults of `@nestjs/authentication`. A session ends after this long
// with no request...
const SESSION_IDLE_TTL: Duration = '1d';
// ...or this long after the sign-in, however active: then the user signs in
// again. It is also the lifetime of the cookie.
const SESSION_ABSOLUTE_TTL: Duration = '7d';
// Activity is written at most this often: not one write per request.
const SESSION_TOUCH_INTERVAL: Duration = '1m';
const EMAIL_VERIFICATION_TTL_HOURS = 24;
const PASSWORD_RESET_TTL_HOURS = 1;

/** Inject with `@Inject(authConfig.KEY) config: ConfigType<typeof authConfig>`. */
export const authConfig = registerAs('auth', () => {
  const env = loadEnv();
  return {
    sessionCookieName: SESSION_COOKIE_NAME,
    sessionIdleTtl: SESSION_IDLE_TTL,
    sessionAbsoluteTtl: SESSION_ABSOLUTE_TTL,
    sessionTouchInterval: SESSION_TOUCH_INTERVAL,
    emailVerificationUrl: env.EMAIL_VERIFICATION_URL,
    emailVerificationTtlHours: EMAIL_VERIFICATION_TTL_HOURS,
    passwordResetUrl: env.PASSWORD_RESET_URL,
    passwordResetTtlHours: PASSWORD_RESET_TTL_HOURS,
  };
});
