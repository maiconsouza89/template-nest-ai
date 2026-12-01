import { z } from 'zod';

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
