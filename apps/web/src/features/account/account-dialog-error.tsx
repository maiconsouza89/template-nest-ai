import { CircleAlertIcon } from 'lucide-react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';

/**
 * What the Server Action of a dialog of the account gives back to it: why
 * the API refused, if it did. A success redirects instead.
 */
export interface AccountDialogState {
  formError?: string;
}

/** A dialog before an answer: no error. */
export const INITIAL_ACCOUNT_DIALOG_STATE: AccountDialogState = {};

/** Why the API refused the action of a dialog, inside it: nothing before a refusal. */
export function AccountDialogError({
  title,
  state,
}: {
  title: string;
  state: AccountDialogState;
}) {
  if (!state.formError) return null;
  return (
    <Alert variant="destructive">
      <CircleAlertIcon />
      <AlertTitle>{title}</AlertTitle>
      <AlertDescription>{state.formError}</AlertDescription>
    </Alert>
  );
}
