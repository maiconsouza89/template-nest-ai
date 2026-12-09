import 'server-only';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import type { ApiClient } from '../api/client';
import { getRequestApi } from '../api/request-api';
import type { components } from '../api/schema';
import { endSessionPath, loginPath } from './safe-next';
import { deleteSession, getSessionToken } from './session';

export type CurrentUser = components['schemas']['UserResponse'];

/**
 * The client of the API for the session of the request: every call carries
 * its token and the `X-Forwarded-For` the web received. `null` without a
 * session.
 *
 * When the API answers one of its calls with a 401, the session ended
 * there: a Server Action calls `await endRefusedSession(next)`.
 */
export async function getAuthenticatedApi(): Promise<ApiClient | null> {
  const token = await getSessionToken();
  return token ? getRequestApi(token) : null;
}

/**
 * What a Server Action does when the API refused (401) its session: drops
 * the cookie and goes to the login, which comes back to `next`.
 */
export async function endRefusedSession(next: string): Promise<never> {
  await deleteSession();
  redirect(loginPath(next));
}

/**
 * The account of the session of `token`, asked to the API once per request.
 * `null` when the API refuses the session (401). Throws when the API does
 * not answer or answers another error.
 */
export const fetchUser = cache(
  async (token: string): Promise<CurrentUser | null> => {
    const api = await getRequestApi(token);
    const { data, response } = await api.GET('/api/v1/users/me', {
      signal: AbortSignal.timeout(5_000),
    });
    if (data) return data;
    if (response.status === 401) return null;
    throw new Error(`GET /users/me answered ${response.status}.`);
  },
);

/**
 * The account of the session, or a redirect: to the login without a
 * session, or, when the API refused it, to `/session/end`, which drops the
 * cookie a page cannot. Both come back to `next` afterwards. The check
 * every closed page and every closed Server Action makes: the proxy only
 * looks at the cookie.
 */
export async function getCurrentUser(next: string): Promise<CurrentUser> {
  const token = await getSessionToken();
  if (!token) redirect(loginPath(next));

  const user = await fetchUser(token);
  return user ?? redirect(endSessionPath(next));
}
