import type { Metadata } from 'next';
import { Suspense } from 'react';
import { OrganizationDetail } from '@/features/organizations/detail/organization-detail';
import { OrganizationHeader } from '@/features/organizations/detail/organization-header';
import { OrganizationMembers } from '@/features/organizations/detail/organization-members';
import { OrganizationNotice } from '@/features/organizations/detail/organization-notice';
import { CancelInvitationAction } from '@/features/organizations/invite/cancel-invitation-action';
import { OrganizationInvitations } from '@/features/organizations/invite/organization-invitations';
import { canRename } from '@/features/organizations/organization-abilities';
import { RemoveMemberAction } from '@/features/organizations/remove-member/remove-member-action';
import { RenameOrganization } from '@/features/organizations/rename/rename-organization';

export const metadata: Metadata = { title: 'Organização' };

export default function OrganizationPage({
  params,
  searchParams,
}: PageProps<'/organizations/[organizationId]'>) {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Carregando…</p>}>
      <OrganizationDetail params={params}>
        {(organization) => (
          <div className="flex flex-col gap-8">
            <OrganizationHeader organization={organization} />
            <OrganizationNotice searchParams={searchParams} />
            {canRename(organization.role) && (
              <RenameOrganization organization={organization} />
            )}
            {/* Streamed apart: the header does not wait for the members. */}
            <Suspense
              fallback={<p className="text-muted-foreground">Carregando…</p>}
            >
              <OrganizationMembers
                organization={organization}
                searchParams={searchParams}
                memberActions={(member) => (
                  <RemoveMemberAction
                    organization={organization}
                    member={member}
                    searchParams={searchParams}
                  />
                  /* 06-papeis acrescenta aqui: <ChangeRoleAction ... /> */
                )}
              />
            </Suspense>
            <Suspense
              fallback={<p className="text-muted-foreground">Carregando…</p>}
            >
              <OrganizationInvitations
                organization={organization}
                searchParams={searchParams}
                invitationActions={(invitation) => (
                  <CancelInvitationAction
                    organization={organization}
                    invitation={invitation}
                    searchParams={searchParams}
                  />
                )}
              />
            </Suspense>
            {/* 07-sair: <LeaveOrganization organization={organization} searchParams={searchParams} /> */}
          </div>
        )}
      </OrganizationDetail>
    </Suspense>
  );
}
