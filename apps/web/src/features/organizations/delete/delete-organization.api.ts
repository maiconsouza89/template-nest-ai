import 'server-only';
import { type ApiAnswer, answerOf } from '@/lib/api/answer';
import type { ApiClient } from '@/lib/api/client';

const TIMEOUT_MS = 5_000;

/**
 * Deletes the organization of `organizationId`, with its members,
 * invitations and tasks: a 204. 403 `forbidden` for another role than
 * owner, 404 `organization_not_found` when it is gone or the account is not
 * a member of it.
 */
export const deleteOrganization = (
  api: ApiClient,
  organizationId: string,
): Promise<ApiAnswer<undefined>> =>
  answerOf(
    api.DELETE('/api/v1/organizations/{organizationId}', {
      params: { path: { organizationId } },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }),
  );
