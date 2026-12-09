import 'server-only';
import { getAuthenticatedApi } from './current-user';
import { deleteSession } from './session';

// Signing out does not wait long for an API that hangs.
const TIMEOUT_MS = 3_000;

/**
 * Ends the session of the request: in the API, if there is one, and in the
 * browser, by dropping the cookie, whatever the API answers. With the API
 * down, the session ends there when it expires. Only in a Server Action or
 * a Route Handler.
 */
export async function signOut(): Promise<void> {
  const api = await getAuthenticatedApi();
  try {
    await api?.POST('/api/v1/auth/logout', {
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    // The API did not answer: nothing else to do here.
  }
  await deleteSession();
}
