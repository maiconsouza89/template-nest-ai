import { type NextRequest, NextResponse } from 'next/server';
import { loadEnv } from './lib/env';
import {
  EXPIRED_SESSION_COOKIE,
  SESSION_COOKIE,
  unsealSession,
} from './lib/session/cookie';
import {
  decideRouteAccess,
  type SessionState,
} from './lib/session/route-access';

/**
 * The optimistic check: runs before every route, reads only the cookie and
 * redirects who has no session away from a closed route. It never calls the
 * API: the real check is `getCurrentUser()`, in the page or the Server
 * Action.
 */
export async function proxy(request: NextRequest) {
  const { pathname, search } = request.nextUrl;
  const { redirectTo, clearCookie } = decideRouteAccess({
    method: request.method,
    pathname,
    search,
    session: await readSessionState(request),
  });

  const response = redirectTo
    ? NextResponse.redirect(new URL(redirectTo, request.nextUrl))
    : NextResponse.next();
  if (clearCookie) response.cookies.set(...EXPIRED_SESSION_COOKIE);
  return response;
}

async function readSessionState(request: NextRequest): Promise<SessionState> {
  const value = request.cookies.get(SESSION_COOKIE)?.value;
  if (value === undefined) return 'none';
  const session = await unsealSession(value, loadEnv().SESSION_SECRET);
  return session ? 'valid' : 'invalid';
}

export const config = {
  // Every route but the static files of Next.js and the metadata files. A
  // file of `public/` is a route like any other: closed, unless listed in
  // route-access.ts.
  matcher: [
    '/((?!_next/static|_next/image|favicon.ico|sitemap.xml|robots.txt).*)',
  ],
};
