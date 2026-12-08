import 'server-only';
import { getRequestApi } from '../api/request-api';
import { renewSession } from './renew-session';
import { deleteSession } from './session';

// Signing out does not wait long for an API that hangs: this, after the
// time of a renewal when the access token is due.
const TIMEOUT_MS = 3_000;

/**
 * Revokes, in the API, the refresh token family of the session of the
 * request, if there is one. Never throws: with the API down or refusing the
 * token, the session ends in the browser, and in the API when its tokens
 * expire. The caller drops or replaces the cookie.
 *
 * Only in a Server Action or a Route Handler: the API asks for an access
 * token it still takes, so a due one is renewed first.
 */
export async function revokeSession(): Promise<void> {
  try {
    const session = await renewSession();
    if (!session) return;
    const api = await getRequestApi(session.accessToken);
    await api.POST('/api/v1/auth/logout', {
      body: { refreshToken: session.refreshToken },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    // The API did not answer: nothing else to do here.
  }
}

/**
 * Ends the session of the request: revokes it in the API, as
 * `revokeSession()`, and drops the cookie. Only in a Server Action or a
 * Route Handler.
 */
export async function signOut(): Promise<void> {
  await revokeSession();
  await deleteSession();
}
