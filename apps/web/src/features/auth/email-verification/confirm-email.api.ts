import 'server-only';
import { answerOf } from '@/lib/api/answer';
import type { ApiClient } from '@/lib/api/client';

const TIMEOUT_MS = 10_000;

/** Confirms the email of the account of `token`, the one of the link. */
export const confirmEmail = (api: ApiClient, token: string) =>
  answerOf(
    api.POST('/api/v1/auth/email/verify', {
      body: { token },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }),
  );
