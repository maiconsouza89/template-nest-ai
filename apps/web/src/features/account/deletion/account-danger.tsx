import { connection } from 'next/server';
import { DangerZone, DangerZoneRow } from '@/components/layout/danger-card';
import { Button } from '@/components/ui/button';
import type { ApiAnswer } from '@/lib/api/answer';
import { getAuthenticatedApi } from '@/lib/session/current-user';
import { EndRefusedSession } from '../end-refused-session';
import { DeleteAccount } from './delete-account';
import {
  type DeletionPreview,
  readDeletionPreview,
} from './read-deletion-preview.api';
import { SoleOwnerAlert } from './sole-owner-alert';

/**
 * The Danger zone of the account, with the row of deleting it, from what
 * the API says it would do, asked on every request, out of `<Suspense>`:
 * it shows without JavaScript. While an organization blocks it, "Excluir
 * conta" disabled on the right and, below, the alert, with a link to each;
 * otherwise the button that opens the dialog. A preview the API did not
 * give tells so below, and the rest of the tab stays; a session it refused
 * goes to the login, as the tab does.
 */
export async function AccountDanger() {
  await connection();
  const api = await getAuthenticatedApi();
  const answer = api ? await readDeletionPreview(api) : null;
  if (answer?.status === 401) return <EndRefusedSession tab="danger" />;
  return (
    <DangerZone>
      <DangerZoneRow
        title="Excluir conta"
        description="Apaga a sua conta e os dados dela para sempre. Não dá para desfazer."
        {...rowParts(answer)}
      />
    </DangerZone>
  );
}

/**
 * The button of the row and what goes below its title, from the preview of
 * the API.
 */
function rowParts(answer: ApiAnswer<DeletionPreview> | null): {
  action?: React.ReactNode;
  children?: React.ReactNode;
} {
  if (!answer?.ok) {
    return {
      children: (
        <p className="text-sm text-muted-foreground">
          Não foi possível carregar a Zona de perigo.
        </p>
      ),
    };
  }
  const { blockingOrganizations, organizationsToDelete } = answer.data;
  if (blockingOrganizations.length > 0) {
    return {
      action: (
        <Button variant="destructive" size="lg" disabled>
          Excluir conta
        </Button>
      ),
      children: <SoleOwnerAlert organizations={blockingOrganizations} />,
    };
  }
  return {
    action: <DeleteAccount organizationsToDelete={organizationsToDelete} />,
  };
}
