import type { Route } from 'next';

/** Where a login goes when `next` is missing or not a path of the web. */
export const DEFAULT_NEXT: Route = '/account';

/**
 * The login page that comes back to `next`, a path of the web, afterwards.
 * With `email`, the field comes filled with it, as for an invitation.
 */
export const loginPath = (next: string, { email }: { email?: string } = {}) =>
  `/login?next=${encodeURIComponent(next)}${email ? `&email=${encodeURIComponent(email)}` : ''}` as const;

/**
 * The Route Handler that drops the cookie of a session the API refused, and
 * goes to the login, which comes back to `next`. Where a page goes on a 401.
 */
export const endSessionPath = (next: string) =>
  `/session/end?next=${encodeURIComponent(next)}` as const;

// Any origin: only there to tell whether `next` leaves it.
const BASE = 'http://web.invalid';

// A backslash, which a browser reads as a slash, and the control characters,
// which it drops from a URL: `/\t/evil.example.com` becomes
// `//evil.example.com`.
const UNSAFE = /[\u0000-\u001f\u007f\\]/;

/**
 * The `next` of the login and of the end of a session, safe to redirect to: a path of the web itself.
 * Anything else, such as `//evil.example.com`, another origin or a path with
 * a backslash or a control character, becomes `/account`.
 */
export function safeNext(next: unknown): Route {
  if (
    typeof next !== 'string' ||
    !next.startsWith('/') ||
    next.startsWith('//') ||
    UNSAFE.test(next)
  ) {
    return DEFAULT_NEXT;
  }
  // The check of last resort: read as a browser reads it, it stays here.
  // `/.//evil.example.com` does, but only as written: its normalized path
  // is `//evil.example.com`, so that one is refused and never given back.
  const url = URL.parse(next, BASE);
  if (url?.origin !== BASE || url.pathname.startsWith('//')) {
    return DEFAULT_NEXT;
  }
  // A path the type of the routes cannot know: it comes from the URL.
  return next as Route;
}
