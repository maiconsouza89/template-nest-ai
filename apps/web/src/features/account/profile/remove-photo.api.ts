import 'server-only';
import { type ApiAnswer, answerOf } from '@/lib/api/answer';
import type { ApiClient } from '@/lib/api/client';

const TIMEOUT_MS = 5_000;

/**
 * Takes the photo of the account of `api` away: 204, also without one. A
 * 403 `email_unverified` for an account not verified, a 401 for a session
 * it refused.
 */
export const removePhoto = (api: ApiClient): Promise<ApiAnswer<undefined>> =>
  answerOf(
    api.DELETE('/api/v1/users/me/photo', {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }),
  );
