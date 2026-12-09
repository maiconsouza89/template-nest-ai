import { LEFT_ORGANIZATION_NOTICE } from '@/lib/navigation';
import type { SearchParams } from '@/lib/search-params';

/**
 * The text of the notice of the organization left, from the query of the
 * list, or `null` without one or without its name. The name comes from the
 * query: it shows only as text.
 */
export function leftNoticeOf(query: Awaited<SearchParams>): string | null {
  const { notice, name } = query;
  return notice === LEFT_ORGANIZATION_NOTICE && typeof name === 'string' && name
    ? `Você saiu da ${name}`
    : null;
}
