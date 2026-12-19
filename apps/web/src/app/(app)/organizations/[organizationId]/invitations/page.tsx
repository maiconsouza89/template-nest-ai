import type { Metadata } from 'next';
import { InviteDialogButton } from '@/features/organizations/invite/invite-dialog';
import { OrganizationInvitations } from '@/features/organizations/invite/organization-invitations';
import { OrganizationTab } from '@/features/organizations/organization-tab';

export const instant = false;

export const metadata: Metadata = { title: 'Organização' };

export default function OrganizationInvitationsPage({
  params,
  searchParams,
}: PageProps<'/organizations/[organizationId]/invitations'>) {
  return (
    <OrganizationTab
      tab="invitations"
      params={params}
      searchParams={searchParams}
      // Only who can invite sees the tab.
      actions={(organization) => (
        <InviteDialogButton organization={organization} tab="invitations" />
      )}
    >
      {(organization) => (
        <OrganizationInvitations organization={organization} />
      )}
    </OrganizationTab>
  );
}
