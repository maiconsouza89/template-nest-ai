import 'server-only';
import { cookies } from 'next/headers';
import { cache } from 'react';
import { loadEnv } from '../env';
import {
  EXPIRED_SESSION_COOKIE,
  SESSION_COOKIE,
  SESSION_COOKIE_OPTIONS,
  type Session,
  sealSession,
  unsealSession,
} from './cookie';
import { nowInSeconds, sessionOf, type TokenPair } from './renewal';

// A page asks for the session more than once: the header, the check of the
// page. By the value of the cookie, so one rewritten by a Server Action is
// read again.
const unseal = cache((value: string) =>
  unsealSession(value, loadEnv().SESSION_SECRET),
);

/**
 * The session of the request, read from the cookie with no call to the API.
 * `null` without a cookie, or with one that does not decrypt or has expired.
 * It only says the browser signed in: `getCurrentUser()` is the real check.
 */
export async function getSession(): Promise<Session | null> {
  // The cookie first: reading it is what keeps the caller out of the
  // prerender, where the environment is not set.
  const value = (await cookies()).get(SESSION_COOKIE)?.value;
  if (!value) return null;
  return unseal(value);
}

/**
 * Writes the cookie of `session`, which lasts as long as it: the 30 days of
 * its refresh token. Only where a cookie can be written: a Server Action or
 * a Route Handler.
 */
export async function writeSession(session: Session): Promise<void> {
  const cookieStore = await cookies();
  const value = await sealSession(session, loadEnv().SESSION_SECRET);
  cookieStore.set(SESSION_COOKIE, value, {
    ...SESSION_COOKIE_OPTIONS,
    maxAge: session.expiresAt - nowInSeconds(),
  });
}

/** Writes the cookie of a new session, the one of the `tokens` of a login. */
export async function createSession(tokens: TokenPair): Promise<void> {
  await writeSession(sessionOf(tokens, nowInSeconds()));
}

/** Drops the cookie. Only in a Server Action or a Route Handler. */
export async function deleteSession(): Promise<void> {
  (await cookies()).set(...EXPIRED_SESSION_COOKIE);
}
