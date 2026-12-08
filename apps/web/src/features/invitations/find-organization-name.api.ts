import 'server-only';
import { answerOf } from '@/lib/api/answer';
import type { ApiClient } from '@/lib/api/client';

const TIMEOUT_MS = 5_000;

/**
 * The name of the organization of `organizationId`, when the account of
 * `api` is a member of it. `undefined` otherwise and when the API does not
 * answer: only a notice depends on it.
 */
export async function findOrganizationName(
  api: ApiClient,
  organizationId: string,
): Promise<string | undefined> {
  const answer = await answerOf(
    api.GET('/api/v1/organizations/{organizationId}', {
      params: { path: { organizationId } },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }),
  );
  return answer.ok ? answer.data.name : undefined;
}
