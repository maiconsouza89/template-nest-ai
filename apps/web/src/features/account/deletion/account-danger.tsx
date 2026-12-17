import { connection } from 'next/server';
import { DangerCard } from '@/components/layout/danger-card';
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
 * The card of deleting the account, from what the API says it would do,
 * asked on every request, out of `<Suspense>`: it shows without
 * JavaScript. While an organization blocks it, the alert, with a link to
 * each, and "Excluir conta" disabled; otherwise the button that opens the
 * dialog. A preview the API did not give tells so, and the rest of the tab
 * stays; a session it refused goes to the login, as the tab does.
 */
export async function AccountDanger() {
  await connection();
  const api = await getAuthenticatedApi();
  const answer = api ? await readDeletionPreview(api) : null;
  if (answer?.status === 401) return <EndRefusedSession tab="danger" />;
  return (
    <DangerCard
      title="Excluir conta"
      description="Apaga a sua conta e os dados dela para sempre. Não dá para desfazer."
    >
      <DangerCardContent answer={answer} />
    </DangerCard>
  );
}

/** What goes under the title of the card, from the preview of the API. */
function DangerCardContent({
  answer,
}: {
  answer: ApiAnswer<DeletionPreview> | null;
}) {
  if (!answer?.ok) {
    return (
      <p className="text-sm text-muted-foreground">
        Não foi possível carregar a Zona de perigo.
      </p>
    );
  }
  const { blockingOrganizations, organizationsToDelete } = answer.data;
  if (blockingOrganizations.length > 0) {
    return (
      <div className="flex flex-col gap-4">
        <SoleOwnerAlert organizations={blockingOrganizations} />
        <Button variant="destructive" className="self-start" disabled>
          Excluir conta
        </Button>
      </div>
    );
  }
  return <DeleteAccount organizationsToDelete={organizationsToDelete} />;
}
