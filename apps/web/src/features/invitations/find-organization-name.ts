import 'server-only';
import { getAuthenticatedApi } from '@/lib/session/current-user';

/**
 * The name of the organization of `organizationId`, when the account of the
 * session is a member of it. `undefined` otherwise, without a session, and
 * when the API does not answer: only a notice depends on it. With an access
 * token that is due, redirects to `/session/refresh`, which comes back to
 * `next`.
 */
export async function findOrganizationName(
  organizationId: string,
  next: string,
): Promise<string | undefined> {
  const api = await getAuthenticatedApi(next);
  return api
    ?.GET('/api/v1/organizations/{organizationId}', {
      params: { path: { organizationId } },
      signal: AbortSignal.timeout(5_000),
    })
    .then(
      ({ data }) => data?.name,
      () => undefined,
    );
}
