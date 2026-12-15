import type { Metadata } from 'next';
import { DeleteOrganization } from '@/features/organizations/delete/delete-organization';
import { LeaveOrganization } from '@/features/organizations/leave/leave-organization';
import { OrganizationTab } from '@/features/organizations/organization-tab';
import { TransferOwnership } from '@/features/organizations/transfer/transfer-ownership';

export const instant = false;

export const metadata: Metadata = { title: 'Organização' };

export default function OrganizationDangerPage({
  params,
  searchParams,
}: PageProps<'/organizations/[organizationId]/danger'>) {
  return (
    <OrganizationTab tab="danger" params={params} searchParams={searchParams}>
      {(organization) => (
        <>
          <LeaveOrganization organization={organization} />
          <TransferOwnership organization={organization} />
          <DeleteOrganization organization={organization} />
        </>
      )}
    </OrganizationTab>
  );
}
