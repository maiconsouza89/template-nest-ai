import 'server-only';
import { type ApiAnswer, answerOf } from '@/lib/api/answer';
import type { ApiClient } from '@/lib/api/client';
import type { Member, OrganizationRole } from '../organization';

const TIMEOUT_MS = 5_000;

/**
 * Gives the member of `userId` the `role` in the organization of
 * `organizationId`: 200 with the member. The API decides whether the account
 * of `api` may: 403 `forbidden`, 404 `member_not_found`, 409 `last_owner`.
 */
export const changeRole = (
  api: ApiClient,
  organizationId: string,
  userId: string,
  role: OrganizationRole,
): Promise<ApiAnswer<Member>> =>
  answerOf(
    api.PATCH('/api/v1/organizations/{organizationId}/members/{userId}', {
      params: { path: { organizationId, userId } },
      body: { role },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }),
  );
