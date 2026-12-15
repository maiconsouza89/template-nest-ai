import type { Metadata } from 'next';
import { ChangeRoleAction } from '@/features/organizations/change-role/change-role-action';
import { OrganizationMembers } from '@/features/organizations/detail/organization-members';
import { OrganizationTab } from '@/features/organizations/organization-tab';
import { RemoveMemberAction } from '@/features/organizations/remove-member/remove-member-action';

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
          memberActions={(member) => (
            <>
              <RemoveMemberAction
                organization={organization}
                member={member}
                searchParams={searchParams}
              />
              <ChangeRoleAction
                organization={organization}
                member={member}
                searchParams={searchParams}
              />
            </>
          )}
        />
      )}
    </OrganizationTab>
  );
}
