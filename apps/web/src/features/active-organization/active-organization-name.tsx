import { connection } from 'next/server';
import { readActiveOrganization } from '@/lib/session/active-organization';
import { OrganizationSwitcher } from './organization-switcher';

/**
 * The active organization, at the top of the sidebar, with the menu that
 * switches it and the shortcuts to the organizations; with none, "Sem
 * organização" and only the shortcuts. Nothing without a session, with one
 * still to choose, or with the API down.
 */
export async function ActiveOrganizationName() {
  await connection();
  const state = await readActiveOrganization();
  if (state.status === 'none') return <OrganizationSwitcher />;
  if (state.status !== 'active') return null;

  return (
    <OrganizationSwitcher
      organization={state.organization}
      organizations={state.organizations}
    />
  );
}
