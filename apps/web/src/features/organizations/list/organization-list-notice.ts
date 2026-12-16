import {
  LEFT_ORGANIZATION_NOTICE,
  ORGANIZATION_DELETED_NOTICE,
} from '@/lib/navigation';
import type { SearchParams } from '@/lib/search-params';

/**
 * The text of the notice of the query of the list, of the organization left
 * or deleted, or `null` without one it knows or without the name. The name
 * comes from the query: it shows only as text.
 */
export function organizationListNoticeOf(
  query: Awaited<SearchParams>,
): string | null {
  const { notice, name } = query;
  if (typeof name !== 'string' || !name) return null;
  switch (notice) {
    case LEFT_ORGANIZATION_NOTICE:
      return `Você saiu da ${name}`;
    case ORGANIZATION_DELETED_NOTICE:
      return `${name} foi excluída`;
    default:
      return null;
  }
}
