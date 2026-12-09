import 'server-only';
import { type ApiAnswer, answerOf } from '../api/answer';
import type { ApiClient } from '../api/client';
import { getRequestApi } from '../api/request-api';
import { type IssuedSession, sessionOfSetCookie } from '../api/session-cookie';
import { getAuthenticatedApi } from './current-user';
import { writeSession } from './session';

// The API is slow on purpose where it hashes a password.
const TIMEOUT_MS = 10_000;

/**
 * Asks the API for a session of `credentials`: the session it opened, as
 * its `Set-Cookie` tells it. The session `api` carries, if any, ends in the
 * API. A success that sets no session is an answer without a problem.
 */
export async function openSession(
  api: ApiClient,
  credentials: { email: string; password: string },
): Promise<ApiAnswer<IssuedSession>> {
  const answer = await answerOf(
    api
      .POST('/api/v1/auth/login', {
        body: credentials,
        signal: AbortSignal.timeout(TIMEOUT_MS),
      })
      .then(({ error, response }) => ({
        error,
        response,
        data: sessionOfSetCookie(response.headers.getSetCookie()),
      })),
  );
  return answer.ok && !answer.data
    ? { ok: false, status: answer.status }
    : (answer as ApiAnswer<IssuedSession>);
}

/**
 * Signs in with `credentials`, for the login and for the sign-in right
 * after a sign-up, and writes the cookie of the new session. The session
 * the browser had, if any, ends in the API, against session fixation; one
 * the API refuses to replace stays as it was. Only in a Server Action or a
 * Route Handler.
 */
export async function signIn(credentials: {
  email: string;
  password: string;
}): Promise<ApiAnswer<IssuedSession>> {
  const api = (await getAuthenticatedApi()) ?? (await getRequestApi());
  const answer = await openSession(api, credentials);
  if (answer.ok) await writeSession(answer.data);
  return answer;
}
