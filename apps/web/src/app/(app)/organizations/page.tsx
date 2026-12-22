import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageBar } from '@/components/layout/page-bar';
import { PageBody } from '@/components/layout/page-body';
import { OrganizationList } from '@/features/organizations/list/organization-list';
import { OrganizationListSkeleton } from '@/features/organizations/list/organization-list-skeleton';
import { organizationsCrumb } from '@/features/organizations/organization';

export const metadata: Metadata = { title: 'Organizações' };

export default function OrganizationsPage({
  searchParams,
}: PageProps<'/organizations'>) {
  return (
    <>
      <PageBar crumbs={[organizationsCrumb(false)]} />
      <PageBody width="list">
        {/* Streamed, with the API: it needs JavaScript to show. */}
        <Suspense fallback={<OrganizationListSkeleton />}>
          <OrganizationList searchParams={searchParams} />
        </Suspense>
        <noscript>
          <p>
            Para ver e gerir as organizações, ligue o JavaScript do navegador.
          </p>
        </noscript>
      </PageBody>
    </>
  );
}
