import 'server-only';
import { type ApiAnswer, answerOf } from './answer';

// The cookie of the session, as the API sets it at the login and reads it on
// every closed route. The web keeps the token in its own cookie and sends it
// back from its server.

/** The name of the cookie the API reads the session from. */
const API_SESSION_COOKIE = '__Host-sid';

// Whether a token is valid is the API's to say. The web only keeps what is
// safe to send back in a `Cookie` header: the base64url the API issues, of
// a bounded length. Anything else is no session, and never goes to the API.
const TOKEN = /^[\w-]{1,512}$/;

/** Whether `value` may be the token of a session. */
export const isSessionToken = (value: string): boolean => TOKEN.test(value);

/** The `Cookie` header that carries the session to the API. */
export const apiSessionCookie = (token: string) =>
  `${API_SESSION_COOKIE}=${token}`;

/** The session the API opened, as its `Set-Cookie` tells it. */
export interface IssuedSession {
  token: string;
  /** Seconds until the session ends however active: its absolute lifetime. */
  maxAge: number;
}

/**
 * The session in the `Set-Cookie` lines of an answer of the API: the one of
 * a login. `null` when none sets the session cookie with a token and a
 * lifetime.
 */
export function sessionOfSetCookie(
  lines: readonly string[],
): IssuedSession | null {
  for (const line of lines) {
    const [pair = '', ...attributes] = line
      .split(';')
      .map((part) => part.trim());
    const separator = pair.indexOf('=');
    if (pair.slice(0, separator) !== API_SESSION_COOKIE) continue;
    const token = pair.slice(separator + 1);
    const maxAge = Number(
      attributes
        .find((attribute) => /^max-age=/i.test(attribute))
        ?.slice('max-age='.length),
    );
    if (isSessionToken(token) && maxAge > 0) return { token, maxAge };
  }
  return null;
}

/**
 * The answer of a call that opens a session, such as a login or a change of
 * the password: the session its `Set-Cookie` tells. A success that sets no
 * session is an answer without a problem.
 */
export async function issuedSessionOf(
  request: Promise<{ error?: unknown; response: Response }>,
): Promise<ApiAnswer<IssuedSession>> {
  const answer = await answerOf(
    request.then(({ error, response }) => ({
      error,
      response,
      data: sessionOfSetCookie(response.headers.getSetCookie()),
    })),
  );
  return answer.ok && !answer.data
    ? { ok: false, status: answer.status }
    : (answer as ApiAnswer<IssuedSession>);
}
