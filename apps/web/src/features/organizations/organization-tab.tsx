import { notFound, redirect } from 'next/navigation';
import { connection } from 'next/server';
import { Fragment } from 'react';
import { PageBar } from '@/components/layout/page-bar';
import { PageBody, type PageWidth } from '@/components/layout/page-body';
import type { SearchParams } from '@/lib/search-params';
import { endSessionPath } from '@/lib/session/safe-next';
import {
  type Organization,
  type OrganizationTabName,
  organizationPath,
  organizationsCrumb,
  organizationTabPath,
} from './organization';
import { canSeeTab } from './organization-abilities';
import { OrganizationHeader } from './organization-header';
import { OrganizationNoScript } from './organization-no-script';
import { OrganizationNotice } from './organization-notice';
import { OrganizationTabs, ORGANIZATION_TAB_LABELS } from './organization-tabs';
import { readOrganization } from './read-organization';

// The lists are wide; the forms and the settings, narrow.
const TAB_WIDTHS: Record<OrganizationTabName, PageWidth> = {
  general: 'form',
  members: 'list',
  invitations: 'list',
  danger: 'form',
};

interface OrganizationTabProps {
  tab: OrganizationTabName;
  params: Promise<{ organizationId: string }>;
  searchParams: SearchParams;
  /** The content of the tab, for the organization the API gave. */
  children: (organization: Organization) => React.ReactNode;
  /** The actions of the bar of the page, as "Convidar", for it. */
  actions?: (organization: Organization) => React.ReactNode;
  /**
   * The block of the logo of the header, for the organization the API
   * gave, in the tab that changes it; without, the avatar alone.
   */
  image?: (organization: Organization) => React.ReactNode;
}

/**
 * The page of the tab `tab` of the organization of the URL, asked to the
 * API on every request: the bar of the page, with the breadcrumb and what
 * `actions` makes of the organization, and, as wide as the tab, the header
 * and the tabs of the area, the notice of the page, what it says without
 * JavaScript in the tabs with dialogs, and what `children` makes of the
 * organization. Not found, the same whether it does not exist, the account
 * is not a member of it, or its role does not see the tab.
 */
export async function OrganizationTab({
  tab,
  params,
  searchParams,
  children,
  actions,
  image,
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
      <>
        <PageBar crumbs={[organizationsCrumb(false)]} />
        <PageBody width="form">
          <h1 className="text-3xl font-semibold">Organização</h1>
          <p className="text-muted-foreground">
            Não foi possível carregar a organização. Tente de novo em instantes.
          </p>
        </PageBody>
      </>
    );
  }
  if (
    reading.status === 'not-found' ||
    !canSeeTab(reading.organization.role, tab)
  ) {
    notFound();
  }
  const { organization } = reading;
  return (
    <>
      <PageBar
        crumbs={[
          organizationsCrumb(true),
          { label: organization.name, href: organizationPath(organization.id) },
          { label: ORGANIZATION_TAB_LABELS[tab] },
        ]}
        actions={
          actions && (
            // Each reading, as after the action of a dialog, closes the
            // dialog of an action.
            <Fragment key={new Date().toISOString()}>
              {actions(organization)}
            </Fragment>
          )
        }
      />
      <PageBody width={TAB_WIDTHS[tab]}>
        <OrganizationHeader
          organization={organization}
          image={image?.(organization)}
        />
        <OrganizationTabs
          organizationId={organization.id}
          role={organization.role}
          current={tab}
        />
        <OrganizationNotice searchParams={searchParams} />
        {/* The General tab has no dialog: its form works without it. */}
        {tab !== 'general' && <OrganizationNoScript />}
        {children(organization)}
      </PageBody>
    </>
  );
}
