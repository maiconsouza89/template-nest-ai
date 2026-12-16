import type { Metadata } from 'next';
import { OrganizationMembers } from '@/features/organizations/members/organization-members';
import { OrganizationTab } from '@/features/organizations/organization-tab';

export const instant = false;

export const metadata: Metadata = { title: 'Organização' };

export default function OrganizationMembersPage({
  params,
  searchParams,
}: PageProps<'/organizations/[organizationId]/members'>) {
  return (
    <OrganizationTab tab="members" params={params} searchParams={searchParams}>
      {(organization) => (
        <OrganizationMembers
          organization={organization}
          searchParams={searchParams}
        />
      )}
    </OrganizationTab>
  );
}
