import 'server-only';
import { answerOf } from '@/lib/api/answer';
import type { ApiClient } from '@/lib/api/client';

const TIMEOUT_MS = 10_000;

/**
 * Whether the email of the account of `api` is verified, asked to the API
 * now. `null` when the API does not take the access token or does not
 * answer.
 */
export async function readEmailVerified(
  api: ApiClient,
): Promise<boolean | null> {
  const answer = await answerOf(
    api.GET('/api/v1/users/me', { signal: AbortSignal.timeout(TIMEOUT_MS) }),
  );
  return answer.ok ? answer.data.emailVerified : null;
}
