import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ChangeRoleAction } from '@/features/organizations/change-role/change-role-action';
import { OrganizationDetail } from '@/features/organizations/detail/organization-detail';
import { OrganizationHeader } from '@/features/organizations/detail/organization-header';
import { OrganizationMembers } from '@/features/organizations/detail/organization-members';
import { OrganizationNotice } from '@/features/organizations/detail/organization-notice';
import { CancelInvitationAction } from '@/features/organizations/invite/cancel-invitation-action';
import { OrganizationInvitations } from '@/features/organizations/invite/organization-invitations';
import { LeaveOrganization } from '@/features/organizations/leave/leave-organization';
import { canRename } from '@/features/organizations/organization-abilities';
import { RemoveMemberAction } from '@/features/organizations/remove-member/remove-member-action';
import { RenameOrganization } from '@/features/organizations/rename/rename-organization';

export const metadata: Metadata = { title: 'Organização' };

export default function OrganizationPage({
  params,
  searchParams,
}: PageProps<'/organizations/[organizationId]'>) {
  return (
    <>
      {/* Streamed, with the API: it needs JavaScript to show. */}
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
              <LeaveOrganization
                organization={organization}
                searchParams={searchParams}
              />
            </div>
          )}
        </OrganizationDetail>
      </Suspense>
      <noscript>
        <p>
          Para ver e gerir as organizações, ligue o JavaScript do navegador.
        </p>
      </noscript>
    </>
  );
}
