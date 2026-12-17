import 'server-only';
import { headers } from 'next/headers';
import { apiSessionCookie } from './session-cookie';
import { type ApiClient, createApiClient } from './client';

/** The longest user agent the API keeps: past it, the rest is cut. */
const USER_AGENT_MAX_LENGTH = 512;

/**
 * The client of the API for the request the web is answering, made on each
 * call and never kept. Every call it makes repeats the `X-Forwarded-For`
 * the web received: without it, the API sees one client, the web, and its
 * limit by IP is shared by every user. It also repeats the `User-Agent` of
 * the browser, cut at what the API keeps: without it, every session the
 * API opens would be of the server of the web, an unknown device. With
 * `sessionToken`, it also sends the session as the cookie the API reads.
 *
 * Nothing else of the request of the browser goes: an `Origin` of its own
 * would make the API refuse the writes as coming from another site.
 */
export async function getRequestApi(sessionToken?: string): Promise<ApiClient> {
  const received = await headers();
  const forwardedFor = received.get('x-forwarded-for');
  const userAgent = received.get('user-agent');
  return createApiClient({
    ...(forwardedFor && { 'X-Forwarded-For': forwardedFor }),
    ...(userAgent && {
      'User-Agent': userAgent.slice(0, USER_AGENT_MAX_LENGTH),
    }),
    ...(sessionToken && { Cookie: apiSessionCookie(sessionToken) }),
  });
}
