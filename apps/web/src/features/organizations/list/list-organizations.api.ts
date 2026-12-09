import 'server-only';
import { type ApiAnswer, answerOf } from '@/lib/api/answer';
import type { ApiClient } from '@/lib/api/client';
import type { operations } from '@/lib/api/schema';

/** A page of the organizations of the account, and the cursor of the next. */
export type OrganizationPage =
  operations['OrganizationsController_list_api_v1']['responses'][200]['content']['application/json'];

const PAGE_SIZE = 20;
const TIMEOUT_MS = 5_000;

/**
 * The page of the organizations the account of `api` is a member of, after
 * `cursor`, the `nextCursor` of the page before; the first without it.
 */
export function listOrganizations(
  api: ApiClient,
  cursor?: string,
): Promise<ApiAnswer<OrganizationPage>> {
  return answerOf(
    api.GET('/api/v1/organizations', {
      params: { query: { limit: PAGE_SIZE, cursor } },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }),
  );
}
