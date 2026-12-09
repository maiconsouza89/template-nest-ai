import 'server-only';
import { type ApiAnswer, answerOf } from '@/lib/api/answer';
import type { ApiClient } from '@/lib/api/client';
import type { Organization } from '../organization';

const TIMEOUT_MS = 5_000;

/**
 * The organization of `organizationId`, with the role in it of the account
 * of `api`. A 404 when the account is not a member of it, or it does not
 * exist; a 400 when the id is not a UUID.
 */
export const findOrganization = (
  api: ApiClient,
  organizationId: string,
): Promise<ApiAnswer<Organization>> =>
  answerOf(
    api.GET('/api/v1/organizations/{organizationId}', {
      params: { path: { organizationId } },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }),
  );
