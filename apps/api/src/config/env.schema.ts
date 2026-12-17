import { z } from 'zod';

const csv = (value: string) =>
  value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);

// An http(s) URL: the front-end pages the links of the emails open (with
// `?token=...`), and the addresses of the bucket.
const httpUrl = z.url({ protocol: /^https?$/, hostname: /.+/ });

/**
 * Every environment variable the app reads. Add a variable here, in
 * `.env.example` and in the namespace that exposes it.
 */
export const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'production', 'test'])
    .default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(4000),
  // The hostname rule rejects `postgres:app@host/db`, a URL missing its `//`.
  DATABASE_URL: z.url({ protocol: /^postgres(ql)?$/, hostname: /.+/ }),
  SMTP_URL: z.url({ protocol: /^smtps?$/, hostname: /.+/ }),
  MAIL_FROM: z.string(),
  EMAIL_VERIFICATION_URL: httpUrl,
  PASSWORD_RESET_URL: httpUrl,
  ORGANIZATION_INVITATION_URL: httpUrl,
  // The page of the organizations; one is at `<ORGANIZATION_URL>/<id>`.
  ORGANIZATION_URL: httpUrl,
  // The S3-compatible bucket of the images: AWS S3, Cloudflare R2 or the
  // RustFS of docker-compose.yml. The credentials come only from these
  // variables, never from `AWS_*`.
  S3_ENDPOINT: httpUrl,
  S3_REGION: z.string().min(1),
  S3_BUCKET: z.string().min(1),
  // Where a browser downloads an image from: the bucket's address or a CDN's.
  S3_PUBLIC_URL: httpUrl,
  // `true` for `<endpoint>/<bucket>/<key>`, as RustFS needs; `false` for
  // `<bucket>.<endpoint>/<key>`.
  S3_FORCE_PATH_STYLE: z.stringbool(),
  S3_ACCESS_KEY_ID: z.string().min(1),
  S3_SECRET_ACCESS_KEY: z.string().min(1),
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
