import type { SessionRequest } from '@nestjs/authentication';

/** The longest user agent kept: it is what the client claims, of any size. */
const MAX_USER_AGENT_LENGTH = 512;

/**
 * What a new session keeps of the request that opens it, for the account to
 * recognize its sessions: the user agent, cut, and the IP of the client,
 * which the adapter reads through the trusted proxies. What the request lacks
 * stays out. Never answered by the API.
 */
export function sessionMetadata({ headers, ip }: SessionRequest): {
  userAgent?: string;
  ip?: string;
} {
  const userAgent = headers['user-agent'];
  return {
    ...(userAgent && {
      userAgent: userAgent.slice(0, MAX_USER_AGENT_LENGTH),
    }),
    ...(ip && { ip }),
  };
}
