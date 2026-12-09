import { loginPath, safeNext } from './safe-next';

/** What the cookie of the request says, with no call to the API. */
export type SessionState =
  /** No cookie. */
  | 'none'
  /** A cookie with the token of a session, which the API may still refuse. */
  | 'valid'
  /** A cookie that is not the token of a session. */
  | 'invalid';

export interface RouteAccessInput {
  method: string;
  pathname: string;
  /** The query string, with its `?`, or empty. */
  search: string;
  session: SessionState;
}

export interface RouteAccess {
  /** Where to send the request, instead of the route it asked for. */
  redirectTo?: string;
  /** The cookie is useless: tell the browser to drop it. */
  clearCookie: boolean;
}

// Closed by default: a route is public only when it is listed here.
// `/session/end` decides by itself: it drops a session the API refused and
// goes to the login. `/verify-email` and `/reset-password` are the pages of the links of
// emails, opened with or without a session; `/forgot-password` asks for the
// second, which forgetting the password does not need a sign-out for.
// `/accept-invitation` decides by itself, from the invitation and the
// session.
const PUBLIC_ROUTES: readonly string[] = [
  '/',
  '/health',
  '/session/end',
  '/verify-email',
  '/forgot-password',
  '/reset-password',
  '/accept-invitation',
];
// Only for who has no session: with one, the request goes to the account.
// `/register/invitation` is the page of `/register?invitation=`, by a
// rewrite the proxy runs before: only typed by hand is it seen here.
const GUEST_ROUTES: readonly string[] = [
  '/login',
  '/register',
  '/register/invitation',
];

/**
 * The optimistic check of the proxy, as a pure function: it decides from
 * the cookie alone whether the request goes on, and never calls the API.
 */
export function decideRouteAccess({
  method,
  pathname,
  search,
  session,
}: RouteAccessInput): RouteAccess {
  const clearCookie = session === 'invalid';
  const isGuestRoute = GUEST_ROUTES.includes(pathname);

  if (session === 'valid') {
    // Only a navigation: the POST of the login or sign-up form of a tab
    // opened before the session existed still reaches its Server Action,
    // whose login ends, in the API, the session it replaces.
    const isNavigation = method === 'GET' || method === 'HEAD';
    // Where the login would have gone: if the API refused the session, that
    // page sends to `/session/end`, and back to the login with it.
    const next = safeNext(new URLSearchParams(search).get('next'));
    return isGuestRoute && isNavigation
      ? { redirectTo: next, clearCookie }
      : { clearCookie };
  }
  if (isGuestRoute || PUBLIC_ROUTES.includes(pathname)) return { clearCookie };

  return { redirectTo: loginPath(pathname + search), clearCookie };
}
