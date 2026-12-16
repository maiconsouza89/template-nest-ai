import 'server-only';
import { type ApiAnswer, answerOf } from '@/lib/api/answer';
import type { ApiClient } from '@/lib/api/client';
import type { Organization } from '../organization';

// The API only answers after it tried to send the email to the new owner,
// which a slow SMTP server holds for more than 5 s, as the invitation.
// Giving up before that would show an error for a transfer that was made.
const TIMEOUT_MS = 30_000;

/**
 * Transfers the ownership of the organization of `organizationId` to the
 * member of `userId`, and the account of `api` becomes an admin: the
 * organization as it sees it now. 403 `forbidden` for another role than
 * owner, 404 `member_not_found`, 409 `already_owner`.
 */
export const transferOwnership = (
  api: ApiClient,
  organizationId: string,
  userId: string,
): Promise<ApiAnswer<Organization>> =>
  answerOf(
    api.POST('/api/v1/organizations/{organizationId}/transfer', {
      params: { path: { organizationId } },
      body: { userId },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }),
  );
