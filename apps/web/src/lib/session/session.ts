import 'server-only';
import { cookies } from 'next/headers';
import type { components } from '../api/schema';
import { loadEnv } from '../env';
import {
  EXPIRED_SESSION_COOKIE,
  SESSION_COOKIE,
  SESSION_COOKIE_OPTIONS,
  type Session,
  sealSession,
  unsealSession,
} from './cookie';

/** The tokens of a login, as the API answers them. */
type TokenPair = components['schemas']['TokenPairResponse'];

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
  return unsealSession(value, loadEnv().SESSION_SECRET);
}

/**
 * Writes the cookie of a new session. Only where a cookie can be written: a
 * Server Action or a Route Handler.
 */
export async function createSession(tokens: TokenPair): Promise<void> {
  const cookieStore = await cookies();
  // There is no renewal yet: the session ends with its access token.
  const expiresAt = Math.floor(Date.now() / 1000) + tokens.expiresIn;
  const value = await sealSession(
    {
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
      accessExpiresAt: expiresAt,
      expiresAt,
    },
    loadEnv().SESSION_SECRET,
  );
  cookieStore.set(SESSION_COOKIE, value, {
    ...SESSION_COOKIE_OPTIONS,
    maxAge: tokens.expiresIn,
  });
}

/** Drops the cookie. Only in a Server Action or a Route Handler. */
export async function deleteSession(): Promise<void> {
  (await cookies()).set(...EXPIRED_SESSION_COOKIE);
}
