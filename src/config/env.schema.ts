import { z } from 'zod';

const csv = (value: string) =>
  value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

// What a browser sends in `Origin`: scheme, host and port, nothing after.
// Origins are compared as whole strings, so a wildcard would match nothing.
const isOrigin = (value: string) =>
  /^https?:/.test(value) &&
  !value.includes('*') &&
  URL.canParse(value) &&
  new URL(value).origin === value;

// A named range, an address or a subnet in CIDR notation. The adapter refuses
// a `/0` subnet: trusting every address is spelled `true`.
const proxySchema = z.union([
  z.enum(['loopback', 'linklocal', 'uniquelocal']),
  z.ipv4(),
  z.ipv6(),
  z.cidrv4(),
  z.cidrv6(),
]);
const isProxy = (value: string) =>
  !value.endsWith('/0') && proxySchema.safeParse(value).success;

// What HS256 needs: a key as long as its hash.
const MIN_JWT_SECRET_BYTES = 32;

/**
 * How long after a sign-in its refresh tokens can still be exchanged, however
 * often: then the user signs in again. No refresh token outlives it.
 */
export const REFRESH_TOKEN_FAMILY_TTL_DAYS = 90;

const UNIT_SECONDS = { s: 1, m: 60, h: 3_600, d: 86_400 };
const durationSeconds = (duration: string) =>
  Number(duration.slice(0, -1)) *
  UNIT_SECONDS[duration.slice(-1) as keyof typeof UNIT_SECONDS];

// A token lifetime: a number and a unit (s, m, h or d). Whole seconds at
// least: a token carries its expiry in seconds, so a shorter lifetime would
// issue tokens that are already expired.
const durationSchema = z.string().regex(/^[1-9]\d{0,3}[smhd]$/, {
  error: 'expected a number up to 9999 and a unit, such as 15m or 30d',
});

/**
 * Every environment variable the app reads. Add a variable here, in
 * `.env.example` and in the namespace that exposes it.
 */
export const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  // The hostname rule rejects `postgres:app@host/db`, a URL missing its `//`.
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/, hostname: /.+/ }),
  SMTP_URL: z.url({ protocol: /^smtps?$/, hostname: /.+/ }),
  // `orders@example.com` or `Orders <orders@example.com>`. The mailer parses it
  // and stops the boot when it is not an address.
  MAIL_FROM: z.string(),
  // Signs the access tokens (HS256), which needs 32 bytes or more. Changing it
  // invalidates every token already issued.
  JWT_SECRET: z
    .string()
    .refine((secret) => Buffer.byteLength(secret) >= MIN_JWT_SECRET_BYTES, {
      error: `expected a secret of at least ${MIN_JWT_SECRET_BYTES} bytes, such as the output of "openssl rand -base64 32"`,
    }),
  // How long an access token is accepted. It cannot be revoked before that,
  // so keep it short.
  ACCESS_TOKEN_TTL: durationSchema.default('15m'),
  // How long a refresh token can be exchanged for a new pair. Each exchange
  // starts the count again, until the family expires.
  REFRESH_TOKEN_TTL: durationSchema
    .refine(
      (ttl) =>
        durationSeconds(ttl) <= REFRESH_TOKEN_FAMILY_TTL_DAYS * UNIT_SECONDS.d,
      {
        error: `expected at most ${REFRESH_TOKEN_FAMILY_TTL_DAYS}d: the user signs in again that long after the sign-in`,
      },
    )
    .default('30d'),
  // The page of the front end that the email verification link opens. It
  // receives `?token=...` and POSTs the token to `/auth/email/verify`: the
  // link itself must confirm nothing, because mail scanners follow links.
  EMAIL_VERIFICATION_URL: z.url({ protocol: /^https?$/, hostname: /.+/ }),
  // The page of the front end that the password reset link opens. It receives
  // `?token=...`, asks for the new password and POSTs both to
  // `/auth/password/reset`.
  PASSWORD_RESET_URL: z.url({ protocol: /^https?$/, hostname: /.+/ }),
  // Origins a browser may call the API from. Empty allows none.
  CORS_ORIGINS: z
    .string()
    .default('')
    .transform(csv)
    .refine((origins) => origins.every(isOrigin), {
      error:
        'expected comma-separated origins, such as https://app.example.com',
    }),
  // Serves the OpenAPI document and Swagger UI. Unset, it is on everywhere
  // but in production.
  OPENAPI_ENABLED: z
    .stringbool({ truthy: ['true'], falsy: ['false'] })
    .optional(),
  // Proxies whose `X-Forwarded-*` headers are trusted: `false` (none), a list
  // of `loopback`, `linklocal`, `uniquelocal`, addresses and subnets, or `true`
  // (all). With `true` the client IP is whatever the client sends, unless the
  // proxy overwrites `X-Forwarded-For` and nothing else reaches the app.
  TRUST_PROXY: z
    .string()
    .default('false')
    .transform((value) =>
      value === 'true' || value === 'false' ? value === 'true' : csv(value),
    )
    .refine((value) => typeof value === 'boolean' || value.every(isProxy), {
      error:
        'expected true, false or comma-separated proxies, such as loopback,10.0.0.0/8',
    }),
  // How long an idle keep-alive connection stays open. It must outlast the
  // idle timeout of the load balancer in front (60 s on an AWS ALB), or the
  // balancer reuses a connection the app has just closed and answers 502.
  KEEP_ALIVE_TIMEOUT_MS: z.coerce.number().int().min(1).default(65_000),
  // How long the app keeps serving after SIGTERM, with `/health` and `/ready`
  // answering 503, so the load balancer stops routing to it before it closes.
  // Unset, it is 5 s in production and 0 elsewhere.
  SHUTDOWN_DELAY_MS: z.coerce.number().int().min(0).optional(),
});

// `PORT=` (a compose file passing an unset variable through) means "not set".
function parseEnv(env: Record<string, unknown>) {
  return envSchema.safeParse(
    Object.fromEntries(Object.entries(env).filter(([, value]) => value !== '')),
  );
}

/**
 * `ConfigModule`'s `validate` hook: stops the boot naming every invalid
 * variable. Returns the input untouched, as strings, because that is what
 * `ConfigModule` copies from `.env` into `process.env`, where `readEnv` finds
 * it; a parsed array or object would not be copied.
 */
export function validateEnv(
  env: Record<string, unknown>,
): Record<string, unknown> {
  const result = parseEnv(env);
  if (!result.success) {
    const problems = result.error.issues.map(
      (issue) => `${issue.path.join('.')}: ${issue.message}`,
    );
    throw new Error(`Config validation error:\n${problems.join('\n')}`);
  }
  return env;
}

/** The typed environment, for the config namespaces (`registerAs`). */
export function readEnv() {
  const result = parseEnv(process.env);
  if (!result.success) throw result.error;
  return result.data;
}
