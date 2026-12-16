import 'server-only';
import type { ApiClient } from '@/lib/api/client';
import { type ApiAnswer, answerOf } from '@/lib/api/answer';
import type { AssigneeOption } from './assignee-select';

const TIMEOUT_MS = 5_000;

// The most members the field of the assignee offers: one page of the API.
const LIMIT = 100;

/** The members to choose from, or the refusal of the API. */
export type AssignableMembers =
  | { ok: true; members: AssigneeOption[] }
  | Extract<ApiAnswer<never>, { ok: false }>;

/**
 * The members of the organization of `organizationId` that a task may have
 * as its assignee, in the order of their emails: the first 100, a limit of
 * the example. A refusal of the API, or no answer, gives its status and
 * problem.
 */
export async function listAssignableMembers(
  api: ApiClient,
  organizationId: string,
): Promise<AssignableMembers> {
  const answer = await answerOf(
    api.GET('/api/v1/organizations/{organizationId}/members', {
      params: { path: { organizationId }, query: { limit: LIMIT } },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }),
  );
  if (!answer.ok) return answer;
  const members = answer.data.items
    .map(({ userId, email, name }) => ({ id: userId, email, name }))
    .sort((a, b) => a.email.localeCompare(b.email));
  return { ok: true, members };
}
