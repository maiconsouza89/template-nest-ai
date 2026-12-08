import 'server-only';
import { answerOf } from '@/lib/api/answer';
import type { ApiClient } from '@/lib/api/client';

const TIMEOUT_MS = 10_000;

/**
 * Asks the API for a reset link to `email`. It answers the same whether or
 * not the email has an account.
 */
export const sendResetLink = (api: ApiClient, email: string) =>
  answerOf(
    api.POST('/api/v1/auth/password/forgot', {
      body: { email },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }),
  );
