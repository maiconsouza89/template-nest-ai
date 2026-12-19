import 'server-only';
import { cookies } from 'next/headers';
import { cache } from 'react';
import { answerOf } from '../api/answer';
import {
  type ActiveOrganization,
  type ActiveOrganizationChoice,
  activeOrganizationOf,
  organizationToKeep,
} from './active-organization-choice';
import {
  EXPIRED_ORGANIZATION_COOKIE,
  ORGANIZATION_COOKIE,
  ORGANIZATION_COOKIE_MAX_AGE,
  SESSION_COOKIE_OPTIONS,
} from './cookie';
import { getAuthenticatedApi } from './current-user';

export type { ActiveOrganization };

/**
 * The active organization of the session of the request: `active`, with it
 * and the organizations to switch to; `choose`, when the account has to pick
 * one of several; `none`, when it is a member of none; `unavailable`, when
 * the API did not answer; `signed-out`, without a session the API accepts.
 */
export type ActiveOrganizationState = ActiveOrganizationChoice | Unanswered;

type Unanswered = { status: 'unavailable' } | { status: 'signed-out' };

// The dialog and the menu show the first page of the organizations.
const PAGE_SIZE = 20;
const TIMEOUT_MS = 5_000;

/** The organizations of the account of the session, or why there are none. */
async function fetchOrganizations(): Promise<
  ActiveOrganization[] | Unanswered
> {
  const api = await getAuthenticatedApi();
  if (!api) return { status: 'signed-out' };

  const answer = await answerOf(
    api.GET('/api/v1/organizations', {
      params: { query: { limit: PAGE_SIZE } },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    }),
  );
  if (answer.ok) {
    return answer.data.items.map(({ id, name, logoUrl, role }) => ({
      id,
      name,
      logoUrl,
      role,
    }));
  }
  return { status: answer.status === 401 ? 'signed-out' : 'unavailable' };
}

const readCookie = async () =>
  (await cookies()).get(ORGANIZATION_COOKIE)?.value;

/**
 * The active organization, decided from the cookie and the organizations
 * the API lists, once per request. It writes no cookie, so a Server
 * Component can call it: an account with one organization has it as the
 * active one with no cookie at all, which also covers the member another
 * account removed. Nothing else reads the cookie.
 */
export const readActiveOrganization = cache(
  async (): Promise<ActiveOrganizationState> => {
    const organizations = await fetchOrganizations();
    if (!Array.isArray(organizations)) return organizations;
    return activeOrganizationOf(organizations, await readCookie());
  },
);

/**
 * Writes the cookie of the active organization, with no call to the API:
 * for who already knows the account is a member of it. Only in a Server
 * Action or a Route Handler.
 */
export async function writeActiveOrganization(id: string): Promise<void> {
  (await cookies()).set(ORGANIZATION_COOKIE, id, {
    ...SESSION_COOKIE_OPTIONS,
    maxAge: ORGANIZATION_COOKIE_MAX_AGE,
  });
}

/** Drops the cookie. Only in a Server Action or a Route Handler. */
export async function deleteActiveOrganization(): Promise<void> {
  (await cookies()).set(...EXPIRED_ORGANIZATION_COOKIE);
}

/**
 * Brings the cookie up to date after something changed the organizations
 * of the account: keeps `preferredId`, the one just created or joined; else
 * the active one, while it still is of the account; else its only one; and
 * drops the cookie with several or none. Gives back the state after that.
 * Asks the API again, not the answer of the request: the list may have just
 * changed. When the API does not answer, the cookie stays as it was. Only
 * in a Server Action or a Route Handler.
 */
export async function syncActiveOrganization(
  preferredId?: string,
): Promise<ActiveOrganizationState> {
  return keepActiveOrganization(preferredId, await readCookie());
}

/**
 * Chooses the active organization again after a login, whatever the cookie
 * says: it may be of another session. Keeps the only organization of the
 * account, and drops the cookie with several or none. Gives back the state
 * after that. When the API does not answer, the cookie stays as it was.
 * Only in a Server Action or a Route Handler.
 */
export async function resetActiveOrganization(): Promise<ActiveOrganizationState> {
  return keepActiveOrganization(undefined, undefined);
}

/** Writes the cookie `organizationToKeep()` decides, or drops it. */
async function keepActiveOrganization(
  preferredId: string | undefined,
  currentId: string | undefined,
): Promise<ActiveOrganizationState> {
  const organizations = await fetchOrganizations();
  if (!Array.isArray(organizations)) return organizations;

  const id = organizationToKeep(organizations, preferredId, currentId);
  if (id) await writeActiveOrganization(id);
  else await deleteActiveOrganization();
  return activeOrganizationOf(organizations, id);
}
