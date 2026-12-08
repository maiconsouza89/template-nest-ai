import 'server-only';
import { answerOf } from '@/lib/api/answer';
import type { ApiClient } from '@/lib/api/client';

const TIMEOUT_MS = 10_000;

/**
 * The id of the only organization of the account of `api`, as one just
 * created from an invitation. `undefined` when it has none and when the API
 * does not answer: only a notice depends on it.
 */
export async function findOnlyOrganization(
  api: ApiClient,
): Promise<string | undefined> {
  const answer = await answerOf(
    api.GET('/api/v1/organizations', {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }),
  );
  return answer.ok ? answer.data.items[0]?.id : undefined;
}
