import 'server-only';
import createClient, { type Client } from 'openapi-fetch';
import { loadEnv } from '../env';
import type { paths } from './schema';

let client: Client<paths> | undefined;

/**
 * The typed client of the API, created on the first call: nothing here reads
 * the environment when the module loads. The only place that knows the URL
 * of the API.
 *
 * No `client.use()`: with a middleware, openapi-fetch calls `Math.random()`,
 * which breaks prerendering with Cache Components. A header for every
 * request goes in a `fetch` passed to `createClient({ fetch })`.
 */
export function getApiClient(): Client<paths> {
  client ??= createClient<paths>({ baseUrl: loadEnv().API_URL });
  return client;
}
