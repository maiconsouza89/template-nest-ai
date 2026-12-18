'use client';

import { useActionState } from 'react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Spinner } from '@/components/ui/spinner';
import type { Invitation, Organization } from '../organization';
import {
  OrganizationDialogError,
  INITIAL_DIALOG_STATE,
} from '../organization-dialog-error';
import { cancelInvitationAction } from './actions';

/**
 * The alert dialog that cancels `invitation` to `organization`. A refusal
 * stays in the dialog; a success shows the tab again, which closes it.
 */
export function CancelInvitationDialog({
  organization,
  invitation,
  open,
  onOpenChange,
}: {
  organization: Pick<Organization, 'id'>;
  invitation: Invitation;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [state, formAction, pending] = useActionState(
    cancelInvitationAction,
    INITIAL_DIALOG_STATE,
  );
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          {/* From the API: whose invitation it cancels. */}
          <AlertDialogTitle>{`Cancelar o convite para ${invitation.email}?`}</AlertDialogTitle>
          <AlertDialogDescription>
            O link do convite deixa de funcionar.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <OrganizationDialogError
          title="Não foi possível cancelar o convite"
          state={state}
        />
        <form action={formAction} className="contents">
          <input type="hidden" name="organizationId" value={organization.id} />
          <input type="hidden" name="invitationId" value={invitation.id} />
          <input type="hidden" name="email" value={invitation.email} />
          <AlertDialogFooter>
            <AlertDialogCancel size="lg">Voltar</AlertDialogCancel>
            <AlertDialogAction
              type="submit"
              variant="destructive"
              size="lg"
              disabled={pending}
            >
              {pending && <Spinner />}
              Cancelar convite
            </AlertDialogAction>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
