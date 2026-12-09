import 'server-only';
import { cookies } from 'next/headers';
import { type IssuedSession, isSessionToken } from '../api/session-cookie';
import {
  EXPIRED_SESSION_COOKIE,
  SESSION_COOKIE,
  SESSION_COOKIE_OPTIONS,
} from './cookie';

/**
 * The token of the session of the request, read from the cookie with no
 * call to the API. `null` without a cookie, or with one that is not a token.
 * It only says the browser signed in: `getCurrentUser()` is the real check.
 */
export async function getSessionToken(): Promise<string | null> {
  const value = (await cookies()).get(SESSION_COOKIE)?.value;
  return value && isSessionToken(value) ? value : null;
}

/**
 * Writes the cookie of a session the API opened, for as long as the API
 * keeps it at most. Only where a cookie can be written: a Server Action or
 * a Route Handler.
 */
export async function writeSession({
  token,
  maxAge,
}: IssuedSession): Promise<void> {
  (await cookies()).set(SESSION_COOKIE, token, {
    ...SESSION_COOKIE_OPTIONS,
    maxAge,
  });
}

/** Drops the cookie. Only in a Server Action or a Route Handler. */
export async function deleteSession(): Promise<void> {
  (await cookies()).set(...EXPIRED_SESSION_COOKIE);
}
