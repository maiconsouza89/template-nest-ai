import 'server-only';
import { type ApiAnswer, answerOf } from '@/lib/api/answer';
import type { ApiClient } from '@/lib/api/client';
import type { Invitation } from '../organization';

// The API only answers after it tried to send the email, which a slow SMTP
// server holds for more than 15 s, as the sign-up. Giving up before that
// would show an error for an invitation that was sent.
const TIMEOUT_MS = 30_000;

/**
 * Invites `email` to the organization of `organizationId` as `role`, in
 * place of the pending invitation of the email, if any: the API sends the
 * email with the link.
 */
export const inviteMember = (
  api: ApiClient,
  organizationId: string,
  email: string,
  role: Invitation['role'],
): Promise<ApiAnswer<Invitation>> =>
  answerOf(
    api.POST('/api/v1/organizations/{organizationId}/invitations', {
      params: { path: { organizationId } },
      body: { email, role },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }),
  );
