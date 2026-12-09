import 'server-only';
import { fetchUser } from './current-user';
import { deleteSession, getSessionToken } from './session';

/**
 * Drops the cookie of the request when the API refuses its session (401),
 * and only then: asked first, so that a link of another site to
 * `/session/end` signs nobody out. Whether the browser has a session that
 * goes on. Throws when the API does not answer or answers another error.
 *
 * Only in a Route Handler or a Server Action, which can write the cookie.
 */
export async function dropRefusedSession(): Promise<boolean> {
  const token = await getSessionToken();
  if (!token) return false;
  if (await fetchUser(token)) return true;
  await deleteSession();
  return false;
}
