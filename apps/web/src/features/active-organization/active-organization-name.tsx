import { connection } from 'next/server';
import { readActiveOrganization } from '@/lib/session/active-organization';
import { OrganizationSwitcher } from './organization-switcher';

/**
 * The name of the active organization, in the header, with the menu that
 * switches it. Nothing without one: no session, no organization, one still
 * to choose, or the API down.
 */
export async function ActiveOrganizationName() {
  await connection();
  const state = await readActiveOrganization();
  if (state.status !== 'active') return null;

  return (
    <OrganizationSwitcher
      organization={state.organization}
      organizations={state.organizations}
    />
  );
}
