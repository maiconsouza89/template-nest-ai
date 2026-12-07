import { redirect } from 'next/navigation';
import type { NextRequest } from 'next/server';
import { renewSession } from '@/lib/session/renew-session';
import { loginPath, safeNext } from '@/lib/session/safe-next';

/**
 * Where a page sends the browser when the access token of its session is
 * due: a page cannot write the cookie. Renews the session and goes back to
 * `next`; without a session, or with one the API no longer renews, goes to
 * the login. A `GET` because it changes nothing but the session of the
 * cookie it receives.
 */
export async function GET(request: NextRequest) {
  const next = safeNext(request.nextUrl.searchParams.get('next'));
  let session;
  try {
    session = await renewSession({ force: true });
  } catch {
    // The API did not answer: the session stays as it is, to try again.
    return new Response(
      'Não foi possível renovar a sessão. Tente de novo em instantes.',
      {
        status: 503,
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'no-store',
        },
      },
    );
  }
  redirect(session ? next : loginPath(next));
}
