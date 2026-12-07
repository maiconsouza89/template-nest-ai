import 'server-only';
import createClient, { type Client } from 'openapi-fetch';
import { loadEnv } from '../env';
import type { paths } from './schema';

export type ApiClient = Client<paths>;

/**
 * A typed client of the API that sends `headers` in every call. The only
 * place that knows the URL of the API, read when the client is made: nothing
 * here reads the environment when the module loads.
 *
 * To answer a request of the web, use `getRequestApi()`, which adds the
 * headers of who is asking. This one is for what runs outside a request.
 *
 * No `client.use()`: with a middleware, openapi-fetch calls `Math.random()`,
 * which breaks prerendering with Cache Components.
 */
export function createApiClient(headers?: Record<string, string>): ApiClient {
  return createClient<paths>({ baseUrl: loadEnv().API_URL, headers });
}
