import 'server-only';
import { connection } from 'next/server';
import { fetchUser } from '@/lib/session/current-user';
import { getSessionToken } from '@/lib/session/session';

/**
 * The id of the account that sees the page, for the actions of the rows:
 * the one of their own row is leaving. `null` without a session, or with
 * `/users/me` down: the rows only lose the action, and the page checked the
 * session already.
 */
export async function viewerIdOf(): Promise<string | null> {
  await connection();
  const token = await getSessionToken();
  if (!token) return null;
  const viewer = await fetchUser(token).catch(() => null);
  return viewer?.id ?? null;
}
