import 'server-only';
import { type ApiAnswer, answerOf } from '@/lib/api/answer';
import type { ApiClient } from '@/lib/api/client';

// The API only answers after it tried to send the email to who was removed,
// which a slow SMTP server holds for more than 5 s, as the invitation.
// Giving up before that would show an error for a removal that was made.
const TIMEOUT_MS = 30_000;

/**
 * Removes the member of `userId` from the organization of `organizationId`:
 * a 204. The API decides whether the account of `api` may: 403 `forbidden`,
 * 404 `member_not_found`, 409 `last_owner`.
 */
export const removeMember = (
  api: ApiClient,
  organizationId: string,
  userId: string,
): Promise<ApiAnswer<undefined>> =>
  answerOf(
    api.DELETE('/api/v1/organizations/{organizationId}/members/{userId}', {
      params: { path: { organizationId, userId } },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }),
  );
