import 'server-only';
import { type ApiAnswer, answerOf } from '@/lib/api/answer';
import type { ApiClient } from '@/lib/api/client';
import type { components } from '@/lib/api/schema';

type Invitation = components['schemas']['InvitationResponse'];

// The API only answers after it tried to send the email, which a slow SMTP
// server holds for more than 15 s: the timeout of the dialog Convidar.
const TIMEOUT_MS = 30_000;

/**
 * Invites `email` to the organization of `organizationId` as `role`, as the
 * dialog Convidar does: the API sends the email with the link. A 400 on
 * `email`, a 403 `email_unverified` or `forbidden`, a 404 when the account
 * is not a member, a 409 `already_member`, a 503 `email_delivery_failed`.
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
