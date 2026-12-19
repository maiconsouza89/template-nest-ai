import type { Metadata } from 'next';
import { DangerZone } from '@/components/layout/danger-card';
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
        <DangerZone>
          <LeaveOrganization organization={organization} />
          <TransferOwnership organization={organization} />
          <DeleteOrganization organization={organization} />
        </DangerZone>
      )}
    </OrganizationTab>
  );
}
