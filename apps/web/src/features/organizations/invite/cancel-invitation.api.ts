import 'server-only';
import { type ApiAnswer, answerOf } from '@/lib/api/answer';
import type { ApiClient } from '@/lib/api/client';

const TIMEOUT_MS = 5_000;

/**
 * Cancels the pending invitation of `invitationId` to the organization of
 * `organizationId`: a 204. The API decides whether the account of `api`
 * may: 403 `forbidden`, 404 `invitation_not_found`.
 */
export const cancelInvitation = (
  api: ApiClient,
  organizationId: string,
  invitationId: string,
): Promise<ApiAnswer<undefined>> =>
  answerOf(
    api.DELETE(
      '/api/v1/organizations/{organizationId}/invitations/{invitationId}',
      {
        params: { path: { organizationId, invitationId } },
        signal: AbortSignal.timeout(TIMEOUT_MS),
      },
    ),
  );
