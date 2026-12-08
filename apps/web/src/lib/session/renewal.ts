import type { components } from '../api/schema';
import type { Session } from './cookie';

/** The tokens of a login or of a renewal, as the API answers them. */
export type TokenPair = components['schemas']['TokenPairResponse'];

/**
 * How long a session lasts after its last renewal, in seconds: the 30 days
 * of a refresh token of the API (`REFRESH_TOKEN_TTL`, in
 * apps/api/src/config/auth.config.ts), which does not say it in its answer.
 */
export const SESSION_TTL_SECONDS = 30 * 24 * 60 * 60;

/** With less than this left, in seconds, the access token is renewed. */
const RENEWAL_MARGIN_SECONDS = 60;

/**
 * For how long, in seconds, the tokens of a renewal count as just issued:
 * the result of the exchange is kept this long, for the requests that still
 * carry the cookie of before, and a renewal asked again in it is not made.
 */
export const RENEWAL_WINDOW_SECONDS = 30;

/** The time `Session` counts in: seconds since 1970. */
export const nowInSeconds = () => Math.floor(Date.now() / 1000);

/** The session of `tokens`, issued at `now`. */
export function sessionOf(tokens: TokenPair, now: number): Session {
  return {
    accessToken: tokens.accessToken,
    refreshToken: tokens.refreshToken,
    issuedAt: now,
    accessExpiresAt: now + tokens.expiresIn,
    expiresAt: now + SESSION_TTL_SECONDS,
  };
}

/**
 * Whether to renew before calling the API: the access token has expired or
 * has less than 60 s left. Never more than half of its life: a token that
 * lasts a minute or less would be due as soon as it is issued, and its
 * renewal would never end.
 */
export function isAccessTokenDue(session: Session, now: number): boolean {
  const life = session.accessExpiresAt - session.issuedAt;
  const margin = Math.min(RENEWAL_MARGIN_SECONDS, life / 2);
  return session.accessExpiresAt - now < margin;
}

/** Whether the tokens come from a login or a renewal of a moment ago. */
export function wasJustIssued(session: Session, now: number): boolean {
  return now - session.issuedAt < RENEWAL_WINDOW_SECONDS;
}

/**
 * Whether to exchange the refresh token of `session`: its access token is
 * due. With `force`, also when it is not, as after the API refused it,
 * unless the tokens were issued a moment ago: then another request of the
 * browser has just renewed.
 */
export function shouldRenew(
  session: Session,
  now: number,
  { force = false } = {},
): boolean {
  return (
    isAccessTokenDue(session, now) || (force && !wasJustIssued(session, now))
  );
}
