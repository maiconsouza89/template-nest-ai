import { z } from 'zod';

const csv = (value: string) =>
  value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

// The front-end pages that the links of the emails open, with `?token=...`.
const pageUrl = z.url({ protocol: /^https?$/, hostname: /.+/ });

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
  MAIL_FROM: z.string(),
  // HS256 needs a key of 32 bytes or more; never hash or pad one to fit.
  JWT_SECRET: z.string().refine((secret) => Buffer.byteLength(secret) >= 32, {
    error:
      'expected a secret of at least 32 bytes, such as the output of "openssl rand -base64 32"',
  }),
  EMAIL_VERIFICATION_URL: pageUrl,
  PASSWORD_RESET_URL: pageUrl,
  ORGANIZATION_INVITATION_URL: pageUrl,
  // Origins a browser may call the API from. Empty allows none.
  CORS_ORIGINS: z.string().default('').transform(csv),
  // Unset, the documentation is served everywhere but in production.
  OPENAPI_ENABLED: z.stringbool().optional(),
  // Proxies whose `X-Forwarded-*` headers are trusted: `true` (all), `false`
  // (none) or a list of names, addresses and subnets, which the adapter checks.
  TRUST_PROXY: z
    .string()
    .default('false')
    .transform((value) =>
      value === 'true' || value === 'false' ? value === 'true' : csv(value),
    ),
});

type Env = z.infer<typeof envSchema>;

let env: Env | undefined;

// The typed environment, parsed once per process. In the app, `ConfigModule`
// has copied `.env` to `process.env` by the time a namespace calls it.
export function loadEnv(): Env {
  if (env) return env;
  // `PORT=` (a compose file passing an unset variable through) means "not set".
  const set = Object.entries(process.env).filter(([, value]) => value !== '');
  const result = envSchema.safeParse(Object.fromEntries(set));
  if (!result.success) {
    const problems = result.error.issues.map(
      (issue) => `${issue.path.join('.')}: ${issue.message}`,
    );
    throw new Error(`Config validation error:\n${problems.join('\n')}`);
  }
  env = result.data;
  return env;
}
