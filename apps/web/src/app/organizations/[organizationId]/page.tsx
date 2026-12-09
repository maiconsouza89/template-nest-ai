import type { Metadata } from 'next';
import { Suspense } from 'react';
import { OrganizationDetail } from '@/features/organizations/detail/organization-detail';
import { OrganizationHeader } from '@/features/organizations/detail/organization-header';
import { OrganizationMembers } from '@/features/organizations/detail/organization-members';

export const metadata: Metadata = { title: 'Organização' };

export default function OrganizationPage({
  params,
  searchParams,
}: PageProps<'/organizations/[organizationId]'>) {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Carregando…</p>}>
      <OrganizationDetail params={params}>
        {(organization) => (
          <div className="flex flex-col gap-8">
            <OrganizationHeader organization={organization} />
            {/* 03-renomear: <RenameOrganization organization={organization} /> */}
            {/* Streamed apart: the header does not wait for the members. */}
            <Suspense
              fallback={<p className="text-muted-foreground">Carregando…</p>}
            >
              <OrganizationMembers
                organization={organization}
                searchParams={searchParams}
              />
            </Suspense>
            {/* 05-convidar: <OrganizationInvitations organization={organization} searchParams={searchParams} /> */}
            {/* 07-sair: <LeaveOrganization organization={organization} searchParams={searchParams} /> */}
          </div>
        )}
      </OrganizationDetail>
    </Suspense>
  );
}
