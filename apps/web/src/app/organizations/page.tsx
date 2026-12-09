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
      {/* Streamed, with the API: it needs JavaScript to show. */}
      <Suspense fallback={<p className="text-muted-foreground">Carregando…</p>}>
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
