import 'server-only';
import { answerOf } from '@/lib/api/answer';
import type { ApiClient } from '@/lib/api/client';

// The API is slow on purpose where it hashes a password.
const TIMEOUT_MS = 10_000;

/**
 * Asks the API for the tokens of `credentials`, for the login and for the
 * sign-in right after a sign-up.
 */
export const requestTokens = (
  api: ApiClient,
  credentials: { email: string; password: string },
) =>
  answerOf(
    api.POST('/api/v1/auth/login', {
      body: credentials,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }),
  );
