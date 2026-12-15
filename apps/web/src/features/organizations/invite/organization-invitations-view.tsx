import Link from 'next/link';
import {
  type Invitation,
  type Organization,
  organizationTabPath,
} from '../organization';
import { InvitationRow } from './invitation-row';
import type { InvitationPage } from './list-invitations.api';

const HEADING_ID = 'organization-invitations';

interface OrganizationInvitationsViewProps {
  organization: Organization;
  /** The page of the invitations, or `null` when the API did not give it. */
  page: InvitationPage | null;
  /** The actions on each invitation, for the viewer. */
  invitationActions?: (invitation: Invitation) => React.ReactNode;
  /** The form of the invitation, over the list. */
  children: React.ReactNode;
}

/**
 * The section of the pending invitations: the form, the invitations of a
 * page of them, and the link to the next one.
 */
export function OrganizationInvitationsView({
  organization,
  page,
  invitationActions,
  children,
}: OrganizationInvitationsViewProps) {
  return (
    <section aria-labelledby={HEADING_ID} className="flex flex-col gap-4">
      <h2 id={HEADING_ID} className="text-xl font-semibold">
        Convites pendentes
      </h2>
      {children}
      {!page ? (
        <p className="text-muted-foreground">
          Não foi possível carregar os convites.
        </p>
      ) : page.items.length === 0 ? (
        <p className="text-muted-foreground">Nenhum convite pendente.</p>
      ) : (
        <ul aria-label="Convites" className="divide-y">
          {page.items.map((invitation) => (
            <InvitationRow key={invitation.id} invitation={invitation}>
              {invitationActions?.(invitation)}
            </InvitationRow>
          ))}
        </ul>
      )}
      {page?.nextCursor && (
        <Link
          href={organizationTabPath(organization.id, 'invitations', {
            invitationsCursor: page.nextCursor,
          })}
          className="self-start underline"
        >
          Mais convites
        </Link>
      )}
    </section>
  );
}
