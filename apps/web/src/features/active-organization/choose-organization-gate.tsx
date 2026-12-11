import { connection } from 'next/server';
import { readActiveOrganization } from '@/lib/session/active-organization';
import { ChooseOrganizationDialog } from './choose-organization-dialog';

/**
 * Opens the dialog over any page, while the account has several
 * organizations and none of them is the active one.
 */
export async function ChooseOrganizationGate() {
  await connection();
  const state = await readActiveOrganization();
  if (state.status !== 'choose') return null;

  return <ChooseOrganizationDialog organizations={state.organizations} />;
}
