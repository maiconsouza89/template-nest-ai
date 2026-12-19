import { connection } from 'next/server';
import { canInvite } from '@/lib/organization-roles';
import { readActiveOrganization } from '@/lib/session/active-organization';
import { CommandPalette, type CommandPaletteProps } from './command-palette';

/**
 * The command palette with the active organization of the session and the
 * organizations of the account. Without an active one (none, one still to
 * choose, or the API down), the palette has none. The layout gives the
 * actions, of other features: the search of the tasks and the switch.
 */
export async function ActiveCommandPalette(
  props: Pick<CommandPaletteProps, 'searchTasks' | 'chooseOrganization'>,
) {
  await connection();
  const state = await readActiveOrganization();
  if (state.status !== 'active') return <CommandPalette {...props} />;

  const { id, role } = state.organization;
  return (
    <CommandPalette
      {...props}
      organization={{ id, canInvite: canInvite(role) }}
      organizations={state.organizations.map(({ id, name }) => ({ id, name }))}
    />
  );
}
