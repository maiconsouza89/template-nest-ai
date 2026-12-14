import type { Route } from 'next';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { readActiveOrganization } from '@/lib/session/active-organization';
import { MainNavLinks, MainNavList } from './main-nav-links';

// Without the active organization yet, or without one at all: the list.
const ORGANIZATIONS: Route = '/organizations';

/**
 * The main navigation of the sidebar: the home, the tasks and the active
 * organization. Real links, also without JavaScript; until the session and
 * the URL are read, "Organização" goes to the list and none is marked.
 */
export function MainNav() {
  return (
    <Suspense fallback={<MainNavList organizationHref={ORGANIZATIONS} />}>
      <ActiveMainNav />
    </Suspense>
  );
}

async function ActiveMainNav() {
  await connection();
  const state = await readActiveOrganization();
  const organizationHref: Route =
    state.status === 'active'
      ? (`/organizations/${encodeURIComponent(state.organization.id)}` as Route)
      : ORGANIZATIONS;
  return <MainNavLinks organizationHref={organizationHref} />;
}
