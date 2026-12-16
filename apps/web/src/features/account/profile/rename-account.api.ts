import 'server-only';
import { type ApiAnswer, answerOf } from '@/lib/api/answer';
import type { ApiClient } from '@/lib/api/client';
import type { components } from '@/lib/api/schema';

type Account = components['schemas']['UserResponse'];

const TIMEOUT_MS = 5_000;

/**
 * Names the account of `api` `name`: the account, named. A 400 on `name`
 * for a name the API refuses, a 401 for a session it refused.
 */
export const renameAccount = (
  api: ApiClient,
  name: string,
): Promise<ApiAnswer<Account>> =>
  answerOf(
    api.PATCH('/api/v1/users/me', {
      body: { name },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }),
  );
