import 'server-only';
import { type ApiAnswer, answerOf } from '@/lib/api/answer';
import type { ApiClient } from '@/lib/api/client';
import type { Organization } from '../organization';

const TIMEOUT_MS = 5_000;

/**
 * Creates an organization of `name`, with the account of `api` as its
 * owner: the organization created. A 400 on `name` for a name the API
 * refuses, a 403 `email_unverified`, a 429 over the limit of creations.
 */
export const createOrganization = (
  api: ApiClient,
  name: string,
): Promise<ApiAnswer<Organization>> =>
  answerOf(
    api.POST('/api/v1/organizations', {
      body: { name },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }),
  );
