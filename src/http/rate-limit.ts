import { normalizeIp, Throttle } from '@nestjs/throttler';

/** A number of requests in a window of time. */
export interface RateLimit {
  limit: number;
  /** The window, in milliseconds. */
  ttl: number;
}

/** What every caller gets, over all the routes together. */
export const DEFAULT_RATE_LIMIT: RateLimit = { limit: 100, ttl: 60_000 };

/**
 * Who a request counts against: the signed-in user, or the address of an
 * anonymous caller. The throttler runs after authentication, so the user is
 * already on the request. An IPv6 address counts as its /64 subnet, or a
 * client would get a fresh limit from each address of its own network.
 */
export function rateLimitTracker(req: Record<string, unknown>): string {
  const user = req.user as { id?: unknown } | null | undefined;
  return typeof user?.id === 'string'
    ? `user:${user.id}`
    : `ip:${normalizeIp(req.ip as string)}`;
}

/**
 * Gives a route a limit of its own, tighter than the default: for routes
 * that are costly or open to abuse (a password hash, an email). The route
 * counts apart, per caller: its requests neither use up the caller's default
 * limit nor are stopped by it.
 */
export function RateLimited(rateLimit: RateLimit): MethodDecorator {
  return Throttle({
    default: {
      ...rateLimit,
      generateKey: (context, tracker) =>
        `${context.getClass().name}.${context.getHandler().name}:${tracker}`,
    },
  });
}
