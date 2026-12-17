import { DangerCard } from '@/components/layout/danger-card';
import { TRANSFER_CARD_ID } from '../transfer-card-id';
import type { Organization } from '../organization';
import type { TransferCandidate } from './list-transfer-candidates.api';
import { TransferOwnershipDialog } from './transfer-ownership-dialog';

/** What the card says when it has no button: why. */
const descriptionWithout = (candidates: readonly TransferCandidate[] | null) =>
  candidates
    ? 'Convide alguém ou promova um membro antes de transferir.'
    : 'Não foi possível carregar os membros.';

/**
 * The card of transferring the ownership: with the members that may
 * receive it, the button that opens its dialog; with none, or when they
 * could not be read (`null`), why there is no button.
 */
export function TransferOwnershipCard({
  organization,
  candidates,
}: {
  organization: Pick<Organization, 'id' | 'name'>;
  candidates: readonly TransferCandidate[] | null;
}) {
  const canTransfer = !!candidates?.length;
  return (
    <DangerCard
      id={TRANSFER_CARD_ID}
      title="Transferir a propriedade"
      description={
        canTransfer
          ? `Passe o seu papel de proprietário a outro membro. Você passa a ser administrador da ${organization.name}.`
          : descriptionWithout(candidates)
      }
    >
      {canTransfer && (
        <TransferOwnershipDialog
          organization={organization}
          candidates={candidates}
        />
      )}
    </DangerCard>
  );
}
