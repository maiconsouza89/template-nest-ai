import { CircleAlertIcon } from 'lucide-react';
import { Alert } from '@/components/ui/alert';
import { OrganizationActionError } from './organization-action-error';
import type { OrganizationActionState } from './organization-problems';

/**
 * What the Server Action of a dialog of the area gives back to it: the
 * error of the refusal, if any. A success redirects instead.
 */
export type DialogActionState = OrganizationActionState<never, object>;

/** A dialog before an answer: no error. */
export const INITIAL_DIALOG_STATE: DialogActionState = { values: {} };

/** Why the API refused the action of a dialog, inside it: nothing before a refusal. */
export function OrganizationDialogError({
  title,
  state,
}: {
  title: string;
  state: OrganizationActionState<string, unknown>;
}) {
  if (!state.formError) return null;
  return (
    <Alert variant="destructive">
      <CircleAlertIcon />
      <OrganizationActionError title={title} state={state} />
    </Alert>
  );
}
