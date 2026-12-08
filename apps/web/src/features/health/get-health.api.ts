import { answerOf } from '@/lib/api/answer';
import type { ApiClient } from '@/lib/api/client';

export interface Health {
  api: 'up' | 'down';
  /** `unknown` when the API did not say: it is down or took too long. */
  database: 'up' | 'down' | 'unknown';
}

// A page waits this long for each probe before it shows the API as down.
const TIMEOUT_MS = 2_000;

/**
 * Reads the liveness and the readiness of the API, with `client`. Never
 * throws: a page shows the API down, it does not fail with it.
 */
export async function getHealth(client: ApiClient): Promise<Health> {
  const probe = async (path: '/health' | '/ready') => {
    const answer = await answerOf(
      client.GET(path, { signal: AbortSignal.timeout(TIMEOUT_MS) }),
    );
    if (answer.ok) return 'ok';
    return answer.status === undefined ? 'none' : 'error';
  };
  const [live, ready] = await Promise.all([probe('/health'), probe('/ready')]);
  if (live !== 'ok') return { api: 'down', database: 'unknown' };
  if (ready === 'none') return { api: 'up', database: 'unknown' };
  // `/ready` answers 503 when the database does not.
  return { api: 'up', database: ready === 'ok' ? 'up' : 'down' };
}
