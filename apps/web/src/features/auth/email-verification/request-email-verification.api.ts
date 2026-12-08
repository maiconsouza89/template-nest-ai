import 'server-only';
import { answerOf } from '@/lib/api/answer';
import type { ApiClient } from '@/lib/api/client';

const TIMEOUT_MS = 10_000;

/**
 * Asks the API for another verification link, to the email of the account
 * of `api`. The links sent before stop working.
 */
export const requestEmailVerification = (api: ApiClient) =>
  answerOf(
    api.POST('/api/v1/auth/email/verification', {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }),
  );
