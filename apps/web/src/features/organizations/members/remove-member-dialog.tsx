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
import type { Member, Organization } from '../organization';
import { removeMemberAction } from './actions';
import {
  OrganizationDialogError,
  INITIAL_DIALOG_STATE,
} from '../organization-dialog-error';

/**
 * The alert dialog that removes `member` from `organization`. A refusal
 * stays in the dialog; a success shows the tab again, which closes it.
 */
export function RemoveMemberDialog({
  organization,
  member,
  open,
  onOpenChange,
}: {
  organization: Pick<Organization, 'id' | 'name'>;
  member: Member;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const [state, formAction, pending] = useActionState(
    removeMemberAction,
    INITIAL_DIALOG_STATE,
  );
  return (
    <AlertDialog open={open} onOpenChange={onOpenChange}>
      <AlertDialogContent>
        <AlertDialogHeader>
          {/* From the API: whom it removes, and from where. */}
          <AlertDialogTitle>{`Remover ${member.email} da ${organization.name}?`}</AlertDialogTitle>
          <AlertDialogDescription>
            {`${member.email} deixa de ver as tarefas e os membros da ${organization.name} e recebe um e-mail avisando.`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <OrganizationDialogError
          title="Não foi possível remover o membro"
          state={state}
        />
        <form action={formAction} className="contents">
          <input type="hidden" name="organizationId" value={organization.id} />
          <input type="hidden" name="userId" value={member.userId} />
          <input type="hidden" name="email" value={member.email} />
          <AlertDialogFooter>
            <AlertDialogCancel size="lg">Cancelar</AlertDialogCancel>
            <AlertDialogAction
              type="submit"
              variant="destructive"
              size="lg"
              disabled={pending}
            >
              {pending && <Spinner />}
              Remover
            </AlertDialogAction>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
