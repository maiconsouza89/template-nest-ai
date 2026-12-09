import type { Metadata } from 'next';
import { Suspense } from 'react';
import { CreateOrganizationForm } from '@/features/organizations/create/create-organization-form';
import { CreateOrganizationSession } from '@/features/organizations/create/create-organization-session';

export const metadata: Metadata = { title: 'Criar organização' };

export default function NewOrganizationPage() {
  return (
    <div className="flex flex-col gap-6">
      <h1 className="text-2xl font-semibold">Criar organização</h1>
      {/* Outside of the boundary: the form works without JavaScript. */}
      <CreateOrganizationForm />
      <Suspense fallback={null}>
        <CreateOrganizationSession />
      </Suspense>
    </div>
  );
}
