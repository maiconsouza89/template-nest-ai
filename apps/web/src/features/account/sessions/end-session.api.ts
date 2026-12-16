import 'server-only';
import { type ApiAnswer, answerOf } from '@/lib/api/answer';
import type { ApiClient } from '@/lib/api/client';

const TIMEOUT_MS = 5_000;

/**
 * Ends the session of `sessionId` of the account of `api`. A 404
 * `session_not_found` for one that already ended or is not of the account,
 * a 400 `current_session` for the one of the request, a 401 for a session
 * it refused.
 */
export const endSession = (
  api: ApiClient,
  sessionId: string,
): Promise<ApiAnswer<undefined>> =>
  answerOf(
    api.DELETE('/api/v1/users/me/sessions/{sessionId}', {
      params: { path: { sessionId } },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }),
  );
