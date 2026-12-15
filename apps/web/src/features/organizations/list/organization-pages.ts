import type { Organization } from '../organization';

/** What the list tells when the API did not give its organizations. */
export const LIST_UNAVAILABLE =
  'Não foi possível carregar as organizações. Tente de novo em instantes.';

/**
 * The organizations in sight with the ones of `page` below them, each once:
 * one already in sight, as one that moved between two readings, stays where
 * it is.
 */
export function appendPage(
  shown: Organization[],
  page: Organization[],
): Organization[] {
  const ids = new Set(shown.map(({ id }) => id));
  return [...shown, ...page.filter(({ id }) => !ids.has(id))];
}
