import type { Metadata } from 'next';
import { InviteDialogButton } from '@/features/organizations/invite/invite-dialog';
import { OrganizationMembers } from '@/features/organizations/members/organization-members';
import { canManageInvitations } from '@/features/organizations/organization-abilities';
import { OrganizationTab } from '@/features/organizations/organization-tab';

export const instant = false;

export const metadata: Metadata = { title: 'Organização' };

export default function OrganizationMembersPage({
  params,
  searchParams,
}: PageProps<'/organizations/[organizationId]/members'>) {
  return (
    <OrganizationTab
      tab="members"
      params={params}
      searchParams={searchParams}
      actions={(organization) =>
        canManageInvitations(organization.role) && (
          <InviteDialogButton organization={organization} tab="members" />
        )
      }
    >
      {(organization) => (
        <OrganizationMembers
          organization={organization}
          searchParams={searchParams}
        />
      )}
    </OrganizationTab>
  );
}
