import type { Route } from 'next';
import type { SearchParams } from '@/lib/search-params';
import { organizationTabPath } from '../organization';

/** What the tab tells when the API did not give its members. */
export const MEMBERS_UNAVAILABLE = 'Não foi possível carregar os membros.';

/** The longest search the API takes, in characters. */
export const MAX_MEMBER_SEARCH = 200;

/**
 * The search of the members in the URL, `?q=`: trimmed, and cut to the 200
 * characters the API takes. Repeated or blank, none. A cursor, of an old
 * link, is left out: the list always opens on its first page.
 */
export function memberSearchOf(
  query: Awaited<SearchParams>,
): string | undefined {
  // The same name many times is none of them.
  const q =
    typeof query.q === 'string'
      ? query.q.trim().slice(0, MAX_MEMBER_SEARCH)
      : '';
  return q || undefined;
}

/** The tab Members of the organization of `organizationId`, with the search `q`, when given. */
export const membersPath = (organizationId: string, q?: string): Route =>
  organizationTabPath(organizationId, 'members', q ? { q } : undefined);
