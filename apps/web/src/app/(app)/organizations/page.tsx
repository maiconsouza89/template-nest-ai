import type { Metadata } from 'next';
import { Suspense } from 'react';
import { OrganizationList } from '@/features/organizations/list/organization-list';
import { OrganizationListSkeleton } from '@/features/organizations/list/organization-list-skeleton';

export const metadata: Metadata = { title: 'Organizações' };

export default function OrganizationsPage({
  searchParams,
}: PageProps<'/organizations'>) {
  return (
    <div className="flex flex-col gap-6">
      {/* Streamed, with the API: it needs JavaScript to show. */}
      <Suspense fallback={<OrganizationListSkeleton />}>
        <OrganizationList searchParams={searchParams} />
      </Suspense>
      <noscript>
        <p>
          Para ver e gerir as organizações, ligue o JavaScript do navegador.
        </p>
      </noscript>
    </div>
  );
}
