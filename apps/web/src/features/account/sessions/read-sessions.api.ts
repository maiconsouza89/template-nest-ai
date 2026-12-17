import 'server-only';
import { type ApiAnswer, answerOf } from '@/lib/api/answer';
import type { ApiClient } from '@/lib/api/client';
import type { AccountSession } from './session';

const TIMEOUT_MS = 5_000;

/**
 * The live sessions of the account of `api`: the one of the request first,
 * then the others from the latest activity. A 401 for a session it refused.
 */
export const readSessions = async (
  api: ApiClient,
): Promise<ApiAnswer<AccountSession[]>> => {
  const answer = await answerOf(
    api.GET('/api/v1/users/me/sessions', {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }),
  );
  return answer.ok ? { ...answer, data: answer.data.items } : answer;
};
