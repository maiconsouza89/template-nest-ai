import 'server-only';
import { type ApiAnswer, answerOf } from '@/lib/api/answer';
import type { ApiClient } from '@/lib/api/client';

const TIMEOUT_MS = 5_000;

/**
 * The account of `api` leaves the organization of `organizationId`: a 204.
 * 404 `organization_not_found` when it is not a member, 409 `last_owner`
 * when it is the only owner. No verified email needed.
 */
export const leaveOrganization = (
  api: ApiClient,
  organizationId: string,
): Promise<ApiAnswer<undefined>> =>
  answerOf(
    api.DELETE('/api/v1/organizations/{organizationId}/membership', {
      params: { path: { organizationId } },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }),
  );
