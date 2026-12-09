import 'server-only';
import { type ApiAnswer, answerOf } from '@/lib/api/answer';
import type { ApiClient } from '@/lib/api/client';
import type { Organization } from '../organization';

const TIMEOUT_MS = 5_000;

/**
 * Renames the organization of `organizationId`: the organization renamed,
 * with the role in it of the account of `api`. A 400 on `name` for a name
 * the API refuses, a 403 `email_unverified` or `forbidden`, a 404 when the
 * account is not a member of it.
 */
export const renameOrganization = (
  api: ApiClient,
  organizationId: string,
  name: string,
): Promise<ApiAnswer<Organization>> =>
  answerOf(
    api.PATCH('/api/v1/organizations/{organizationId}', {
      params: { path: { organizationId } },
      body: { name },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }),
  );
