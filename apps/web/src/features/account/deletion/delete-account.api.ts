import 'server-only';
import { type ApiAnswer, answerOf } from '@/lib/api/answer';
import type { ApiClient } from '@/lib/api/client';

// The API is slow on purpose where it checks a password.
const TIMEOUT_MS = 10_000;

/**
 * Deletes the account of `api`, with its password: the organizations it is
 * the only member of go with it, and every session of it ends. A 422
 * `invalid_password` for a password that is not the one, a 409
 * `sole_owner` while an organization would be left without an owner, a
 * 401 for a session it refused.
 */
export const deleteAccount = (
  api: ApiClient,
  body: { password: string },
): Promise<ApiAnswer<undefined>> =>
  answerOf(
    api.DELETE('/api/v1/users/me', {
      body,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }),
  );
