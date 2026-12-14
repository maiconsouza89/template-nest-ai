import { connection } from 'next/server';
import { Skeleton } from '@/components/ui/skeleton';
import { readActiveOrganization } from '@/lib/session/active-organization';

/**
 * The name of the active organization, in the top bar of the phone, where
 * the sidebar is closed. Nothing without one.
 */
export async function MobileOrganizationName() {
  await connection();
  const state = await readActiveOrganization();
  if (state.status !== 'active') return null;
  return (
    <span className="truncate text-sm font-medium">
      {state.organization.name}
    </span>
  );
}

/** While the organization is read: a line the size of a name. */
export function MobileOrganizationNameSkeleton() {
  return <Skeleton className="h-4 w-24" />;
}
