import 'server-only';
import { cache } from 'react';
import { getAuthenticatedApi } from '@/lib/session/current-user';
import { findOrganization } from './find-organization.api';
import type { Organization } from './organization';

/** What the area of an organization read of it. */
export type OrganizationReading =
  | { status: 'found'; organization: Organization }
  | { status: 'not-found' }
  | { status: 'signed-out' }
  | { status: 'unavailable' };

/**
 * The organization of `organizationId`, with the role in it of the account
 * of the session, once per request: the layout of the area and the page of
 * the tab both ask for it. Only reads: who shows it decides what to do.
 * Not found is the same whether it does not exist, the account is not a
 * member of it, or the id is not a UUID.
 */
export const readOrganization = cache(
  async (organizationId: string): Promise<OrganizationReading> => {
    const api = await getAuthenticatedApi();
    if (!api) return { status: 'signed-out' };
    const answer = await findOrganization(api, organizationId);
    if (answer.ok) return { status: 'found', organization: answer.data };
    if (answer.status === 401) return { status: 'signed-out' };
    // 404 for an organization of others, 400 for an id that is not a UUID.
    if (answer.status === 404 || answer.status === 400) {
      return { status: 'not-found' };
    }
    return { status: 'unavailable' };
  },
);
