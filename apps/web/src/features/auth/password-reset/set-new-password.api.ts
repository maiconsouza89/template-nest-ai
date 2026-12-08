import 'server-only';
import { answerOf } from '@/lib/api/answer';
import type { ApiClient } from '@/lib/api/client';

// The API is slow on purpose where it hashes a password.
const TIMEOUT_MS = 10_000;

/**
 * Sets `password` as the password of the account of `token`, the one of the
 * link of the reset email. The API signs the account out everywhere.
 */
export const setNewPassword = (
  api: ApiClient,
  reset: { token: string; password: string },
) =>
  answerOf(
    api.POST('/api/v1/auth/password/reset', {
      body: reset,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }),
  );
