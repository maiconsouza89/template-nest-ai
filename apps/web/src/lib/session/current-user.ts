import 'server-only';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import type { ApiClient } from '../api/client';
import { getRequestApi } from '../api/request-api';
import type { components } from '../api/schema';
import type { Session } from './cookie';
import { isAccessTokenDue, nowInSeconds, wasJustIssued } from './renewal';
import { loginPath, refreshPath } from './safe-next';
import { getSession } from './session';

export type CurrentUser = components['schemas']['UserResponse'];

/**
 * The client of the API for the session of the request: every call carries
 * its access token and the `X-Forwarded-For` the web received. `null`
 * without a session. With an access token that is due, redirects to
 * `/session/refresh`, which renews it and comes back to `next`.
 *
 * When the API answers one of its calls with a 401, the token was refused
 * before its time: `await redirectRefusedSession(next)`.
 */
export async function getAuthenticatedApi(
  next: string,
): Promise<ApiClient | null> {
  const session = await getPageSession(next);
  return session ? getRequestApi(session.accessToken) : null;
}

/**
 * The session of the request, for a page: with an access token that is
 * due, redirects to `/session/refresh`, which comes back to `next`.
 */
async function getPageSession(next: string): Promise<Session | null> {
  const session = await getSession();
  if (session && isAccessTokenDue(session, nowInSeconds())) {
    redirect(refreshPath(next));
  }
  return session;
}

/**
 * Where a page goes when the API refused (401) the access token of the
 * session within its time: to `/session/refresh`, since renewing may fix
 * it. Not twice in a row, which would never end: with tokens of a moment
 * ago, to the login, with `reauth`, because the proxy would send a browser
 * with a cookie back to the page. Both come back to `next`.
 */
export async function redirectRefusedSession(next: string): Promise<never> {
  const session = await getSession();
  redirect(
    session && !wasJustIssued(session, nowInSeconds())
      ? refreshPath(next)
      : loginPath(next, { reauth: true }),
  );
}

/**
 * The account of `accessToken`, asked to the API once per request. `null`
 * when the API refuses the token (401). Throws when the API does not answer
 * or answers another error.
 */
const fetchUser = cache(
  async (accessToken: string): Promise<CurrentUser | null> => {
    const api = await getRequestApi(accessToken);
    const { data, response } = await api.GET('/api/v1/users/me', {
      signal: AbortSignal.timeout(5_000),
    });
    if (data) return data;
    if (response.status === 401) return null;
    throw new Error(`GET /users/me answered ${response.status}.`);
  },
);

/**
 * The account of the session, for what only shows it: never redirects nor
 * renews. `null` without a session, when the API refuses the token (401)
 * and while the access token is due, until a closed page or a Server Action
 * renews it. Throws when the API does not answer or answers another error.
 */
export async function findCurrentUser(): Promise<CurrentUser | null> {
  const session = await getSession();
  if (!session || isAccessTokenDue(session, nowInSeconds())) return null;
  return fetchUser(session.accessToken);
}

/**
 * The account of the session, or a redirect: to the login without a
 * session, or to `/session/refresh` with an access token that is due or
 * that the API refused. Both come back to `next` afterwards. The check
 * every closed page and every closed Server Action makes: the proxy only
 * looks at the cookie.
 *
 * A Server Action calls `renewSession()` first: the redirect of a renewal
 * would throw its work away.
 */
export async function getCurrentUser(next: string): Promise<CurrentUser> {
  const session = await getPageSession(next);
  if (!session) redirect(loginPath(next));

  const user = await fetchUser(session.accessToken);
  return user ?? redirectRefusedSession(next);
}
