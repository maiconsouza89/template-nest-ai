import type { Metadata } from 'next';
import { LeaveOrganization } from '@/features/organizations/leave/leave-organization';
import { OrganizationTab } from '@/features/organizations/organization-tab';

export const instant = false;

export const metadata: Metadata = { title: 'Organização' };

export default function OrganizationDangerPage({
  params,
  searchParams,
}: PageProps<'/organizations/[organizationId]/danger'>) {
  return (
    <OrganizationTab tab="danger" params={params} searchParams={searchParams}>
      {(organization) => (
        <LeaveOrganization
          organization={organization}
          searchParams={searchParams}
        />
      )}
    </OrganizationTab>
  );
}
