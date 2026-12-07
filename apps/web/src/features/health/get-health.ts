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
  const probe = (path: '/health' | '/ready') =>
    answered(() =>
      client.GET(path, { signal: AbortSignal.timeout(TIMEOUT_MS) }),
    );
  const [live, ready] = await Promise.all([probe('/health'), probe('/ready')]);
  if (live !== 'ok') return { api: 'down', database: 'unknown' };
  if (ready === 'none') return { api: 'up', database: 'unknown' };
  // `/ready` answers 503 when the database does not.
  return { api: 'up', database: ready === 'ok' ? 'up' : 'down' };
}

// openapi-fetch returns a 4xx or 5xx response in `error`, but throws when the
// connection is refused or the request times out.
async function answered(
  call: () => Promise<{ response: Response }>,
): Promise<'ok' | 'error' | 'none'> {
  try {
    const { response } = await call();
    return response.ok ? 'ok' : 'error';
  } catch {
    return 'none';
  }
}
