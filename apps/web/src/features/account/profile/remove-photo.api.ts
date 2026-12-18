import 'server-only';
import { type ApiAnswer, answerOf } from '@/lib/api/answer';
import type { ApiClient } from '@/lib/api/client';
import { STORAGE_CALL_TIMEOUT_MS } from '@/lib/api/storage-timeout';

/**
 * Takes the photo of the account of `api` away: 204, also without one. A
 * 403 `email_unverified` for an account not verified, a 401 for a session
 * it refused.
 */
export const removePhoto = (api: ApiClient): Promise<ApiAnswer<undefined>> =>
  answerOf(
    api.DELETE('/api/v1/users/me/photo', {
      signal: AbortSignal.timeout(STORAGE_CALL_TIMEOUT_MS),
    }),
  );
