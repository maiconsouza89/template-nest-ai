import 'server-only';
import { headers } from 'next/headers';
import { apiSessionCookie } from './session-cookie';
import { type ApiClient, createApiClient } from './client';

/**
 * The client of the API for the request the web is answering, made on each
 * call and never kept. Every call it makes repeats the `X-Forwarded-For`
 * the web received: without it, the API sees one client, the web, and its
 * limit by IP is shared by every user. With `sessionToken`, it also sends
 * the session as the cookie the API reads.
 *
 * Nothing else of the request of the browser goes: an `Origin` of its own
 * would make the API refuse the writes as coming from another site.
 */
export async function getRequestApi(sessionToken?: string): Promise<ApiClient> {
  const forwardedFor = (await headers()).get('x-forwarded-for');
  return createApiClient({
    ...(forwardedFor && { 'X-Forwarded-For': forwardedFor }),
    ...(sessionToken && { Cookie: apiSessionCookie(sessionToken) }),
  });
}
