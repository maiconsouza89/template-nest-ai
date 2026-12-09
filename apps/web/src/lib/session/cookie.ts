import 'server-only';
import { isSessionToken } from '../api/session-cookie';
import type { SessionState } from './route-access';

/**
 * The only cookie of the web: the token of the session the API keeps. The
 * `__Host-Http-` prefix makes the browser refuse it without `Secure` and
 * `HttpOnly`, with a `Domain` or with a `Path` other than `/`.
 */
export const SESSION_COOKIE = '__Host-Http-session';

/** The attributes of the cookie, but its lifetime. */
export const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  // Not `strict`: who arrives from a link in an email would look signed out.
  sameSite: 'lax',
  path: '/',
} as const;

/**
 * How the browser is told to drop the cookie. With the same attributes: it
 * ignores a `Set-Cookie` of a `__Host-` cookie without `Secure`, which is
 * what `cookies().delete(name)` writes.
 */
export const EXPIRED_SESSION_COOKIE = [
  SESSION_COOKIE,
  '',
  { ...SESSION_COOKIE_OPTIONS, maxAge: 0 },
] as const;

/**
 * What the value of the cookie says of the session, with no call to the
 * API: whether it is still open is the API's to say, on each page.
 */
export function sessionStateOf(value: string | undefined): SessionState {
  if (value === undefined) return 'none';
  return isSessionToken(value) ? 'valid' : 'invalid';
}
