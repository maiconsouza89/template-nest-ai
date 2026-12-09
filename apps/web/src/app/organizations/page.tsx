import type { Metadata } from 'next';
import { Suspense } from 'react';
import { OrganizationList } from '@/features/organizations/list/organization-list';

export const metadata: Metadata = { title: 'Organizações' };

export default function OrganizationsPage({
  searchParams,
}: PageProps<'/organizations'>) {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Organizações</h1>
      <Suspense fallback={<p className="text-muted-foreground">Carregando…</p>}>
        <OrganizationList searchParams={searchParams} />
      </Suspense>
    </div>
  );
}
