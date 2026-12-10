import 'server-only';
import { answerOf } from '../api/answer';
import { getAuthenticatedApi } from './current-user';

// A stub of the contract of 01-organizacao-ativa, until its merge: the same
// signature, and only what the list of the tasks needs. No cookie: the
// active organization is the first of the account. The file of that task
// replaces this one whole.

export type ActiveOrganization = { id: string; name: string };

export type ActiveOrganizationState =
  | {
      status: 'active';
      organization: ActiveOrganization;
      organizations: ActiveOrganization[];
    }
  | { status: 'choose'; organizations: ActiveOrganization[] }
  | { status: 'none' }
  | { status: 'unavailable' }
  | { status: 'signed-out' };

/**
 * The active organization of the account of the session, decided from its
 * organizations, asked to the API: the first page of them.
 */
export async function readActiveOrganization(): Promise<ActiveOrganizationState> {
  const api = await getAuthenticatedApi();
  if (!api) return { status: 'signed-out' };
  const answer = await answerOf(
    api.GET('/api/v1/organizations', {
      params: { query: { limit: 20 } },
      signal: AbortSignal.timeout(5_000),
    }),
  );
  if (answer.status === 401) return { status: 'signed-out' };
  if (!answer.ok) return { status: 'unavailable' };
  const organizations = answer.data.items.map(({ id, name }) => ({ id, name }));
  const [organization] = organizations;
  return organization
    ? { status: 'active', organization, organizations }
    : { status: 'none' };
}
