import 'server-only';
import type { ApiAnswer } from '@/lib/api/answer';
import type { ApiClient } from '@/lib/api/client';
import { type IssuedSession, issuedSessionOf } from '@/lib/api/session-cookie';

// The API is slow on purpose where it checks a password.
const TIMEOUT_MS = 10_000;

/**
 * Changes the password of the account of `api`, with its current one: the
 * session the API goes on with, under a new token, as its `Set-Cookie`
 * tells it. The other sessions of the account end. A 422
 * `invalid_password` for a current password that is not the one, a 400 on
 * `newPassword` for one out of the rule, a 401 for a session it refused. A
 * success that sets no session is an answer without a problem.
 */
export const changePassword = (
  api: ApiClient,
  passwords: { currentPassword: string; newPassword: string },
): Promise<ApiAnswer<IssuedSession>> =>
  issuedSessionOf(
    api.POST('/api/v1/users/me/password', {
      body: passwords,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }),
  );
