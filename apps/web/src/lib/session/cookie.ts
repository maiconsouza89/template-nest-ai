import 'server-only';
import { z } from 'zod';
import { isSessionToken } from '../api/session-cookie';
import type { SessionState } from './route-access';

/**
 * The cookie of the session: the token of the session the API keeps. The
 * `__Host-Http-` prefix makes the browser refuse it without `Secure` and
 * `HttpOnly`, with a `Domain` or with a `Path` other than `/`.
 */
export const SESSION_COOKIE = '__Host-Http-session';

/** The attributes of the cookies of the web, but their lifetime. */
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
 * The cookie of the active organization: the id of the one the account
 * chose, or of its only one. Only a preference: the API checks the
 * membership on every call.
 */
export const ORGANIZATION_COOKIE = '__Host-Http-organization';

/** As long as a session lasts at most: 7 days, in seconds. */
export const ORGANIZATION_COOKIE_MAX_AGE = 7 * 24 * 60 * 60;

/** How the browser is told to drop it, as `EXPIRED_SESSION_COOKIE`. */
export const EXPIRED_ORGANIZATION_COOKIE = [
  ORGANIZATION_COOKIE,
  '',
  { ...SESSION_COOKIE_OPTIONS, maxAge: 0 },
] as const;

/**
 * The cookie of the getting started: the ids of the organizations in which
 * the account closed the card, in this browser, separated by dots. Nothing
 * else: the steps are told by the data of the organization.
 */
export const GETTING_STARTED_CLOSED_COOKIE =
  '__Host-Http-getting-started-closed';

/** A year, in seconds: closing the card is not tied to a session. */
export const GETTING_STARTED_CLOSED_COOKIE_MAX_AGE = 365 * 24 * 60 * 60;

/** How many organizations it keeps: the ones closed last. */
const MAX_CLOSED_ORGANIZATIONS = 50;

const organizationId = z.uuid();

/**
 * The ids of the organizations the value of the cookie has the card closed
 * in. What is not an id, as a value edited by hand, is left out, and so are
 * the repeated ones.
 */
export function closedOrganizationsOf(value: string | undefined): string[] {
  const ids = (value ?? '')
    .split('.')
    .filter((part) => organizationId.safeParse(part).success);
  return [...new Set(ids)];
}

/**
 * The value of the cookie with the card closed in the organization of `id`
 * too: at the end, without repeating it, keeping the last 50.
 */
export function withClosedOrganization(
  value: string | undefined,
  id: string,
): string {
  const ids = closedOrganizationsOf(value).filter((closed) => closed !== id);
  return [...ids, id].slice(-MAX_CLOSED_ORGANIZATIONS).join('.');
}

/**
 * What the value of the cookie says of the session, with no call to the
 * API: whether it is still open is the API's to say, on each page.
 */
export function sessionStateOf(value: string | undefined): SessionState {
  if (value === undefined) return 'none';
  return isSessionToken(value) ? 'valid' : 'invalid';
}
