import { notFound, redirect } from 'next/navigation';
import { connection } from 'next/server';
import type { SearchParams } from '@/lib/search-params';
import { endSessionPath } from '@/lib/session/safe-next';
import {
  type Organization,
  type OrganizationTabName,
  organizationTabPath,
} from './organization';
import { canSeeTab } from './organization-abilities';
import { OrganizationNoScript } from './organization-no-script';
import { OrganizationNotice } from './organization-notice';
import { readOrganization } from './read-organization';

interface OrganizationTabProps {
  tab: OrganizationTabName;
  params: Promise<{ organizationId: string }>;
  searchParams: SearchParams;
  /** The content of the tab, for the organization the API gave. */
  children: (organization: Organization) => React.ReactNode;
}

/**
 * The page of the tab `tab` of the organization of the URL, asked to the
 * API on every request: the notice of the page, what it says without
 * JavaScript in the tabs with dialogs, and what `children` makes of the
 * organization. Not found, the same whether it does not exist, the account
 * is not a member of it, or its role does not see the tab.
 */
export async function OrganizationTab({
  tab,
  params,
  searchParams,
  children,
}: OrganizationTabProps) {
  await connection();
  const { organizationId } = await params;
  const reading = await readOrganization(organizationId);
  // The call is the real check of the page: without a session, or with
  // one the API refused (401), it goes to the login, back to the tab.
  if (reading.status === 'signed-out') {
    redirect(endSessionPath(organizationTabPath(organizationId, tab)));
  }
  if (reading.status === 'unavailable') {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="text-3xl font-semibold">Organização</h1>
        <p className="text-muted-foreground">
          Não foi possível carregar a organização. Tente de novo em instantes.
        </p>
      </div>
    );
  }
  if (
    reading.status === 'not-found' ||
    !canSeeTab(reading.organization.role, tab)
  ) {
    notFound();
  }
  return (
    <div className="flex flex-col gap-6">
      <OrganizationNotice searchParams={searchParams} />
      {/* The General tab has no dialog: its form works without it. */}
      {tab !== 'general' && <OrganizationNoScript />}
      {children(reading.organization)}
    </div>
  );
}
