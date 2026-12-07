import 'server-only';
import { redirect } from 'next/navigation';
import { cache } from 'react';
import type { ApiClient } from '../api/client';
import { getRequestApi } from '../api/request-api';
import type { components } from '../api/schema';
import { loginPath } from './safe-next';
import { getSession } from './session';

export type CurrentUser = components['schemas']['UserResponse'];

/**
 * The client of the API for the session of the request: every call carries
 * its access token and the `X-Forwarded-For` the web received. `null`
 * without a session.
 */
export async function getAuthenticatedApi(): Promise<ApiClient | null> {
  const session = await getSession();
  return session ? getRequestApi(session.accessToken) : null;
}

/**
 * The account of the session, asked to the API once per request. `null`
 * without a session or when the API refuses the token (401). Throws when
 * the API does not answer or answers another error.
 */
export const findCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const api = await getAuthenticatedApi();
  if (!api) return null;
  const { data, response } = await api.GET('/api/v1/users/me', {
    signal: AbortSignal.timeout(5_000),
  });
  if (data) return data;
  if (response.status === 401) return null;
  throw new Error(`GET /users/me answered ${response.status}.`);
});

/**
 * The account of the session, or a redirect to the login, which comes back
 * to `next` afterwards. The check every closed page and every closed Server
 * Action makes: the proxy only looks at the cookie.
 */
export async function getCurrentUser(next: string): Promise<CurrentUser> {
  const user = await findCurrentUser();
  // `reauth`: with a cookie the API refused, the proxy would send the login
  // back here.
  if (!user) redirect(loginPath(next, { reauth: true }));
  return user;
}
