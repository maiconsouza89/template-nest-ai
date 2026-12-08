import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import type { InvitationPreviewResult } from './preview-invitation.api';

/**
 * What a page of an invitation shows when the preview has none: one no
 * longer valid, or the limit of the API.
 */
export function InvitationUnavailable({
  result,
}: {
  result: Exclude<InvitationPreviewResult, { status: 'pending' }>;
}) {
  return result.status === 'invalid' ? (
    <Alert variant="destructive">
      <AlertTitle>Este convite não vale mais</AlertTitle>
      <AlertDescription>Peça um novo a quem convidou.</AlertDescription>
    </Alert>
  ) : (
    <Alert variant="destructive">
      <AlertTitle>Não foi possível abrir o convite</AlertTitle>
      <AlertDescription>{result.message}</AlertDescription>
    </Alert>
  );
}
