import { connection } from 'next/server';
import { Button } from '@/components/ui/button';
import { readActiveOrganization } from '@/lib/session/active-organization';

/**
 * The name of the active organization, in the header. Nothing without one:
 * no session, no organization, one still to choose, or the API down.
 */
export async function ActiveOrganizationName() {
  await connection();
  const state = await readActiveOrganization();
  if (state.status !== 'active') return null;

  const { name } = state.organization;
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      aria-label={`Organização ativa: ${name}`}
      className="max-w-40"
    >
      <span className="truncate">{name}</span>
    </Button>
  );
}
