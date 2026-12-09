import { notFound, redirect } from 'next/navigation';
import { connection } from 'next/server';
import { getAuthenticatedApi } from '@/lib/session/current-user';
import { endSessionPath, loginPath } from '@/lib/session/safe-next';
import { type Organization, organizationPath } from '../organization';
import { findOrganization } from './find-organization.api';

interface OrganizationDetailProps {
  params: Promise<{ organizationId: string }>;
  /** The sections of the page, for the organization the API gave. */
  children: (organization: Organization) => React.ReactNode;
}

/**
 * The organization of the URL, asked to the API on every request, for the
 * sections of its page: what `children` makes of it. Not found, the same
 * whether it does not exist or the account is not a member of it.
 */
export async function OrganizationDetail({
  params,
  children,
}: OrganizationDetailProps) {
  await connection();
  const { organizationId } = await params;
  const page = organizationPath(organizationId);
  // The call is the real check of the page: without a session, or with
  // one the API refused (401), it goes to the login.
  const api = await getAuthenticatedApi();
  if (!api) redirect(loginPath(page));
  const answer = await findOrganization(api, organizationId);
  if (answer.status === 401) redirect(endSessionPath(page));
  // 404 for an organization of others, 400 for an id that is not a UUID.
  if (answer.status === 404 || answer.status === 400) notFound();
  if (!answer.ok) {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="text-3xl font-semibold">Organização</h1>
        <p className="text-muted-foreground">
          Não foi possível carregar a organização. Tente de novo em instantes.
        </p>
      </div>
    );
  }
  return children(answer.data);
}
