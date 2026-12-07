import 'server-only';
import { getRequestApi } from '../api/request-api';
import { getSession } from './session';

// Signing out does not wait long for an API that hangs.
const TIMEOUT_MS = 3_000;

/**
 * Revokes, in the API, the refresh token family of the session of the
 * request, if there is one. Never throws: with the API down or refusing the
 * token, the session ends in the browser, and in the API when its tokens
 * expire. The caller drops or replaces the cookie.
 */
export async function revokeSession(): Promise<void> {
  const session = await getSession();
  if (!session) return;
  try {
    const api = await getRequestApi(session.accessToken);
    await api.POST('/api/v1/auth/logout', {
      body: { refreshToken: session.refreshToken },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    // The API did not answer: nothing else to do here.
  }
}
