import 'server-only';
import { headers } from 'next/headers';
import { type ApiClient, createApiClient } from './client';

/**
 * The client of the API for the request the web is answering, made on each
 * call and never kept. Every call it makes repeats the `X-Forwarded-For`
 * the web received: without it, the API sees one client, the web, and its
 * limit by IP is shared by every user. With `accessToken`, it also sends
 * `Authorization`.
 */
export async function getRequestApi(accessToken?: string): Promise<ApiClient> {
  const forwardedFor = (await headers()).get('x-forwarded-for');
  return createApiClient({
    ...(forwardedFor && { 'X-Forwarded-For': forwardedFor }),
    ...(accessToken && { Authorization: `Bearer ${accessToken}` }),
  });
}
