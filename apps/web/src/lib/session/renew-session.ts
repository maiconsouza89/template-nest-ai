import 'server-only';
import { getRequestApi } from '../api/request-api';
import type { Session } from './cookie';
import {
  nowInSeconds,
  RENEWAL_WINDOW_SECONDS,
  sessionOf,
  shouldRenew,
} from './renewal';
import { deleteSession, getSession, writeSession } from './session';
import { createSingleFlight, type SingleFlight } from './single-flight';

// Long: an exchange the web gives up on, and the API then completes, spends
// the refresh token of the cookie, and the next one ends the session.
const TIMEOUT_MS = 10_000;

// One exchange at a time for each refresh token: the API revokes the family
// of a token it receives twice, and the tabs and the prefetches of a browser
// arrive together with the same one. On `globalThis`, not in the module: the
// bundler may load it once for the Route Handlers and again for the pages
// and their Server Actions. It only holds within one instance of the web.
const EXCHANGES = Symbol.for('web.session.exchanges');
type Exchanges = SingleFlight<Session | null>;
const exchanges = ((globalThis as { [EXCHANGES]?: Exchanges })[EXCHANGES] ??=
  createSingleFlight(RENEWAL_WINDOW_SECONDS * 1000));

/**
 * Exchanges `refreshToken` for a new session. `null` when the API refuses
 * the token (401): it is unknown, spent, expired or of a revoked family.
 * Throws when the API does not answer or answers another error.
 */
async function exchange(refreshToken: string): Promise<Session | null> {
  // Only who makes the exchange needs a client: the others wait for it.
  const api = await getRequestApi();
  const { data, response } = await api.POST('/api/v1/auth/refresh', {
    body: { refreshToken },
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  if (data) return sessionOf(data, nowInSeconds());
  if (response.status === 401) return null;
  throw new Error(`POST /auth/refresh answered ${response.status}.`);
}

/**
 * The session of the request with an access token the API still takes:
 * renewed, and the cookie rewritten, when the token is due. `null` without
 * a session or when the API refuses the refresh token, which also drops the
 * cookie. Throws when the API does not answer.
 *
 * Only where a cookie can be written: a Server Action or a Route Handler. A
 * page redirects to `/session/refresh` instead, as `getCurrentUser()` does.
 *
 * With `force`, also renews a token that is not due, as after the API
 * refused it, unless it was issued a moment ago: see `shouldRenew()`.
 */
export async function renewSession({
  force = false,
} = {}): Promise<Session | null> {
  const session = await getSession();
  if (!session) return null;
  if (!shouldRenew(session, nowInSeconds(), { force })) return session;

  const renewed = await exchanges.run(session.refreshToken, () =>
    exchange(session.refreshToken),
  );
  if (renewed) await writeSession(renewed);
  else await deleteSession();
  return renewed;
}
