import 'server-only';
import { EncryptJWT, jwtDecrypt } from 'jose';

/**
 * The only cookie of the web. The `__Host-` prefix makes the browser refuse
 * it without `Secure`, with a `Domain` or with a `Path` other than `/`.
 */
export const SESSION_COOKIE = '__Host-Http-session';

/** The attributes of the cookie, but its lifetime. */
export const SESSION_COOKIE_OPTIONS = {
  httpOnly: true,
  secure: true,
  // Not `strict`: who arrives from a link in an email would look signed out.
  sameSite: 'lax',
  path: '/',
} as const;

/**
 * How the browser is told to drop the cookie. With the same attributes: it
 * ignores a `Set-Cookie` of a `__Host-` cookie without `Secure`, which is
 * what `cookies().delete(name)` writes.
 */
export const EXPIRED_SESSION_COOKIE = [
  SESSION_COOKIE,
  '',
  { ...SESSION_COOKIE_OPTIONS, maxAge: 0 },
] as const;

/** What the cookie holds. The times are in seconds since 1970. */
export interface Session {
  accessToken: string;
  refreshToken: string;
  /** When the tokens were issued: at the login or at the last renewal. */
  issuedAt: number;
  accessExpiresAt: number;
  /** When the session ends, unless renewed: with its refresh token. */
  expiresAt: number;
}

// The secret is the key itself: `dir` has no key to wrap.
const ENCRYPTION = { alg: 'dir', enc: 'A256GCM' } as const;

const toKey = (secret: string) => Buffer.from(secret, 'base64');

/** Encrypts `session` into the value of the cookie, a JWE. */
export function sealSession(session: Session, secret: string): Promise<string> {
  const { issuedAt, expiresAt, ...claims } = session;
  return new EncryptJWT(claims)
    .setProtectedHeader(ENCRYPTION)
    .setIssuedAt(issuedAt)
    .setExpirationTime(expiresAt)
    .encrypt(toKey(secret));
}

/**
 * Reads the value of the cookie. `null` for anything but a session still
 * valid: a value that was tampered with, encrypted with another secret or
 * past its expiration.
 */
export async function unsealSession(
  value: string,
  secret: string,
): Promise<Session | null> {
  try {
    const { payload } = await jwtDecrypt(value, toKey(secret), {
      keyManagementAlgorithms: [ENCRYPTION.alg],
      contentEncryptionAlgorithms: [ENCRYPTION.enc],
      requiredClaims: ['iat', 'exp'],
    });
    const { accessToken, refreshToken, accessExpiresAt, iat, exp } = payload;
    if (
      typeof accessToken !== 'string' ||
      typeof refreshToken !== 'string' ||
      typeof accessExpiresAt !== 'number' ||
      typeof iat !== 'number' ||
      typeof exp !== 'number'
    ) {
      return null;
    }
    return {
      accessToken,
      refreshToken,
      issuedAt: iat,
      accessExpiresAt,
      expiresAt: exp,
    };
  } catch {
    return null;
  }
}
