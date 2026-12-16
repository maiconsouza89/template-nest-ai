import { CircleAlertIcon } from 'lucide-react';
import { Alert } from '@/components/ui/alert';
import { OrganizationActionError } from '../organization-action-error';
import type { MemberActionState } from './member-action-state';

/** Why the API refused the action of a dialog, inside it: nothing before a refusal. */
export function DialogError({
  title,
  state,
}: {
  title: string;
  state: MemberActionState;
}) {
  if (!state.formError) return null;
  return (
    <Alert variant="destructive">
      <CircleAlertIcon />
      <OrganizationActionError title={title} state={state} />
    </Alert>
  );
}
