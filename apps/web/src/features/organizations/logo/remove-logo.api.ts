import 'server-only';
import { type ApiAnswer, answerOf } from '@/lib/api/answer';
import type { ApiClient } from '@/lib/api/client';
import { STORAGE_CALL_TIMEOUT_MS } from '@/lib/api/storage-timeout';

/**
 * Takes the logo of the organization of `organizationId` away: 204, also
 * without one. A 403 `email_unverified` or `forbidden`, a 404 when the
 * account of `api` is not a member of it, a 401 for a session it refused.
 */
export const removeLogo = (
  api: ApiClient,
  organizationId: string,
): Promise<ApiAnswer<undefined>> =>
  answerOf(
    api.DELETE('/api/v1/organizations/{organizationId}/logo', {
      params: { path: { organizationId } },
      signal: AbortSignal.timeout(STORAGE_CALL_TIMEOUT_MS),
    }),
  );
