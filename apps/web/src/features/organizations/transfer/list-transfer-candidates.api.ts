import 'server-only';
import type { PersonAccount } from '@/components/identity/person-account';
import { type ApiAnswer, answerOf } from '@/lib/api/answer';
import type { ApiClient } from '@/lib/api/client';

const TIMEOUT_MS = 5_000;

// The most members the field of the new owner offers: one page of the API,
// as the field of the assignee of a task.
const LIMIT = 100;

/** A member that may receive the ownership: the account, its email and its name. */
export type TransferCandidate = PersonAccount & { id: string };

/** The members to choose from, or the refusal of the API. */
export type TransferCandidates =
  | { ok: true; candidates: TransferCandidate[] }
  | Extract<ApiAnswer<never>, { ok: false }>;

/**
 * The members of the organization of `organizationId` that may receive its
 * ownership, the ones that are not owners, in the order of their emails:
 * out of a page of 100 members, a limit of the example. A refusal of the
 * API, or no answer, gives its status and problem.
 */
export async function listTransferCandidates(
  api: ApiClient,
  organizationId: string,
): Promise<TransferCandidates> {
  const answer = await answerOf(
    api.GET('/api/v1/organizations/{organizationId}/members', {
      params: { path: { organizationId }, query: { limit: LIMIT } },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }),
  );
  if (!answer.ok) return answer;
  const candidates = answer.data.items
    .filter(({ role }) => role !== 'owner')
    .map(({ userId, email, name }) => ({ id: userId, email, name }))
    .sort((a, b) => a.email.localeCompare(b.email));
  return { ok: true, candidates };
}
