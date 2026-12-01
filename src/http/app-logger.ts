import { ConsoleLogger } from '@nestjs/common';

// Masked wherever they appear in a logged object, at any depth and in any
// letter case. The whole key has to match: `token` does not cover `resetToken`.
// String messages are printed as is: never interpolate a secret.
const REDACTED_KEYS = [
  'password',
  'passwordHash',
  'authorization',
  'cookie',
  'set-cookie',
  'secret',
  'accessToken',
  'refreshToken',
  'token',
];

/**
 * The application's logger: one JSON object per line in production, for the
 * platform that collects stdout, and Nest's readable text elsewhere.
 */
export function createAppLogger(nodeEnv: string): ConsoleLogger {
  return new ConsoleLogger({
    json: nodeEnv === 'production',
    // Structured params become top-level fields of the JSON line. A param
    // named like a field of the line itself (`message`, `level`) is dropped.
    flattenParams: true,
    redact: REDACTED_KEYS,
  });
}
