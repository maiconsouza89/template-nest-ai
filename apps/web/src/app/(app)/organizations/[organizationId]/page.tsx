import type { Metadata } from 'next';
import { OrganizationGeneral } from '@/features/organizations/detail/organization-general';
import { OrganizationLogo } from '@/features/organizations/logo/organization-logo';
import { OrganizationTab } from '@/features/organizations/organization-tab';
import { RenameOrganizationForm } from '@/features/organizations/rename/rename-organization-form';

export const instant = false;

export const metadata: Metadata = { title: 'Organização' };

export default function OrganizationGeneralPage({
  params,
  searchParams,
}: PageProps<'/organizations/[organizationId]'>) {
  return (
    <OrganizationTab
      tab="general"
      params={params}
      searchParams={searchParams}
      image={(organization) => <OrganizationLogo organization={organization} />}
    >
      {(organization) => (
        <OrganizationGeneral
          organization={organization}
          nameForm={
            // A new name is a new form: the field and Save start from it.
            <RenameOrganizationForm
              key={organization.name}
              organization={organization}
            />
          }
        />
      )}
    </OrganizationTab>
  );
}
