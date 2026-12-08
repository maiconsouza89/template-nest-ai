import type { Route } from 'next';

/** Where a login goes when `next` is missing or not a path of the web. */
export const DEFAULT_NEXT: Route = '/account';

/**
 * What tells the proxy to show the login to a browser whose cookie still
 * decrypts: the API has refused its token.
 */
export const REAUTH_PARAM = 'reauth';

/**
 * The login page that comes back to `next`, a path of the web, afterwards.
 * With `reauth`, when the API refused the session: the proxy cannot tell,
 * and would send the login of a browser with a cookie back to the account.
 * With `email`, the field comes filled with it, as for an invitation.
 */
export const loginPath = (
  next: string,
  { reauth = false, email }: { reauth?: boolean; email?: string } = {},
) =>
  `/login?next=${encodeURIComponent(next)}${reauth ? `&${REAUTH_PARAM}=1` : ''}${email ? `&email=${encodeURIComponent(email)}` : ''}` as const;

/**
 * The Route Handler that renews the session and comes back to `next`. Where
 * a page goes when the access token is due or the API refused it.
 */
export const refreshPath = (next: string) =>
  `/session/refresh?next=${encodeURIComponent(next)}` as const;

// Any origin: only there to tell whether `next` leaves it.
const BASE = 'http://web.invalid';

// A backslash, which a browser reads as a slash, and the control characters,
// which it drops from a URL: `/\t/evil.example.com` becomes
// `//evil.example.com`.
const UNSAFE = /[\u0000-\u001f\u007f\\]/;

/**
 * The `next` of the login and of the renewal, safe to redirect to: a path of the web itself.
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
