import 'server-only';
import { answerOf } from '@/lib/api/answer';
import type { ApiClient } from '@/lib/api/client';

const TIMEOUT_MS = 10_000;

/**
 * Accepts the invitation of `token` with the account of `api`, which joins
 * its organization.
 */
export const joinOrganization = (api: ApiClient, token: string) =>
  answerOf(
    api.POST('/api/v1/organizations/invitations/accept', {
      body: { token },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }),
  );
