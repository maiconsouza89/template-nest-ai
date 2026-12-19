import type { Metadata } from 'next';
import { Suspense } from 'react';
import { PageBar } from '@/components/layout/page-bar';
import { PageBody } from '@/components/layout/page-body';
import { CreateOrganizationForm } from '@/features/organizations/create/create-organization-form';
import { CreateOrganizationSession } from '@/features/organizations/create/create-organization-session';
import { organizationsCrumb } from '@/features/organizations/organization';

export const metadata: Metadata = { title: 'Criar organização' };

export default function NewOrganizationPage() {
  return (
    <>
      <PageBar
        crumbs={[organizationsCrumb(true), { label: 'Criar organização' }]}
      />
      <PageBody width="form">
        <h1 className="text-2xl font-semibold">Criar organização</h1>
        {/* Outside of the boundary: the form works without JavaScript. */}
        <CreateOrganizationForm />
        <Suspense fallback={null}>
          <CreateOrganizationSession />
        </Suspense>
      </PageBody>
    </>
  );
}
