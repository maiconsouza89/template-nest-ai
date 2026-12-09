import { redirect } from 'next/navigation';
import type { NextRequest } from 'next/server';
import { dropRefusedSession } from '@/lib/session/end-session';
import { loginPath, safeNext } from '@/lib/session/safe-next';

/**
 * Where a page sends the browser when the API refused its session: a page
 * cannot write the cookie. Drops the cookie and goes to the login, which
 * comes back to `next`. With a session the API still takes, goes back to
 * `next` and changes nothing. A `GET`, as the redirect of a page is.
 */
export async function GET(request: NextRequest) {
  const next = safeNext(request.nextUrl.searchParams.get('next'));
  let signedIn;
  try {
    signedIn = await dropRefusedSession();
  } catch {
    // The API did not answer: the cookie stays, to try again.
    return new Response(
      'Não foi possível verificar a sessão. Tente de novo em instantes.',
      {
        status: 503,
        headers: {
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'no-store',
        },
      },
    );
  }
  redirect(signedIn ? next : loginPath(next));
}
