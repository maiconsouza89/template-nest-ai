'use server';

import { redirect } from 'next/navigation';
import {
  endRefusedSession,
  getAuthenticatedApi,
} from '@/lib/session/current-user';
import { loginPath } from '@/lib/session/safe-next';
import type { Organization } from '../organization';
import { listOrganizations } from './list-organizations.api';

const PATH = '/organizations';

/** The next page of the list and the cursor of the page after it; or that it could not be read. */
export type MoreOrganizations =
  | { ok: true; items: Organization[]; nextCursor: string | null }
  | { ok: false };

/**
 * The page of the organizations of the account after `cursor`: the list in
 * sight asks for it by "Carregar mais". The cursor comes from the browser:
 * one that is not a text is none, with no call.
 */
export async function loadMoreOrganizationsAction(
  cursor: string,
): Promise<MoreOrganizations> {
  if (typeof cursor !== 'string' || cursor === '') return { ok: false };

  // The call itself is the real check of the session.
  const api = await getAuthenticatedApi();
  if (!api) redirect(loginPath(PATH));
  const answer = await listOrganizations(api, cursor);
  if (answer.status === 401) await endRefusedSession(PATH);
  if (!answer.ok) return { ok: false };
  const { items, nextCursor } = answer.data;
  return { ok: true, items, nextCursor };
}
