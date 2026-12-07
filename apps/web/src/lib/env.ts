import 'server-only';
import { z } from 'zod';

// The environment of the web, read only on the server. `instrumentation.ts`
// validates it at boot; a variable added here goes in `.env.example` too.
const envSchema = z.object({
  // Not `z.httpUrl()`: it refuses `localhost` and a host such as `api:4000`.
  API_URL: z.url({ protocol: /^https?$/, hostname: /.+/ }),
  // The key of the session cookie (A256GCM): the base64 of exactly 32 bytes.
  SESSION_SECRET: z
    .base64()
    .refine((value) => Buffer.from(value, 'base64').length === 32, {
      error: 'Must be the base64 of exactly 32 bytes: openssl rand -base64 32',
    }),
});

export type Env = z.infer<typeof envSchema>;

/** Validates `source`; the error names each invalid variable. */
export function parseEnv(source: Record<string, string | undefined>): Env {
  const result = envSchema.safeParse(source);
  if (!result.success) {
    const problems = result.error.issues.map(
      (issue) => `${issue.path.join('.')}: ${issue.message}`,
    );
    throw new Error(`Config validation error:\n${problems.join('\n')}`);
  }
  return result.data;
}

let env: Env | undefined;

/**
 * The validated environment, parsed once per process. Call it inside a
 * function, never at the top of a module: `next build` loads the modules of
 * the pages, with no variable set.
 */
export function loadEnv(): Env {
  env ??= parseEnv(process.env);
  return env;
}
