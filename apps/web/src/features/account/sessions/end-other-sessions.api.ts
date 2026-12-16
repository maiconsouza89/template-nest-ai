import 'server-only';
import { type ApiAnswer, answerOf } from '@/lib/api/answer';
import type { ApiClient } from '@/lib/api/client';

const TIMEOUT_MS = 5_000;

/**
 * Ends every session of the account of `api` but the one of the request.
 * A 401 for a session it refused.
 */
export const endOtherSessions = (
  api: ApiClient,
): Promise<ApiAnswer<undefined>> =>
  answerOf(
    api.DELETE('/api/v1/users/me/sessions', {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }),
  );
