import type { SearchParams } from '@/lib/search-params';

/**
 * The role the owner of `userId` asked to step down to, by the query of the
 * page: `?changeRole=<userId>&role=<admin|member>`. Null for any other
 * query, `role=owner` included: that changes nothing.
 */
export function stepDownRoleOf(
  query: Awaited<SearchParams>,
  userId: string,
): 'admin' | 'member' | null {
  const { changeRole, role } = query;
  if (changeRole !== userId) return null;
  return role === 'admin' || role === 'member' ? role : null;
}
