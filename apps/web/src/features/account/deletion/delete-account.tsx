'use client';

import { useActionState, useId } from 'react';
import { FormField } from '@/components/form/form-field';
import { Button } from '@/components/ui/button';
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';
import { Spinner } from '@/components/ui/spinner';
import { AccountDialogError } from '../account-dialog-error';
import { deleteAccountAction } from './actions';
import {
  INITIAL_DELETE_ACCOUNT_STATE,
  PASSWORD_MAX_LENGTH,
} from './delete-account-state';
import type { PreviewOrganization } from './read-deletion-preview.api';
import { SoleOwnerAlert } from './sole-owner-alert';

/** The organizations that go with the account, when there is any. */
function OrganizationsToDelete({
  organizations,
}: {
  organizations: PreviewOrganization[];
}) {
  if (organizations.length === 0) return null;
  return (
    <div className="flex flex-col gap-2 text-sm wrap-anywhere">
      <p>
        Estas organizações, em que você é o único membro, serão excluídas junto,
        com as tarefas delas:
      </p>
      <ul className="list-disc pl-5">
        {organizations.map(({ id, name }) => (
          <li key={id}>{name}</li>
        ))}
      </ul>
    </div>
  );
}

/**
 * The form of the dialog: the organizations that go with the account, the
 * password and the refusal of the API, which stays in it. A `sole_owner`
 * shows, over the password, the organizations that block the deletion,
 * and "Excluir conta" stays disabled. Mounted on each opening, so the
 * password and the refusal of one do not show in the next.
 */
function DeleteAccountForm({
  organizationsToDelete,
}: {
  organizationsToDelete: PreviewOrganization[];
}) {
  const [state, formAction, pending] = useActionState(
    deleteAccountAction,
    INITIAL_DELETE_ACCOUNT_STATE,
  );
  const fieldId = useId();
  // Only given with one at least.
  const blocking = state.blockingOrganizations;
  return (
    <form action={formAction} className="contents">
      <AccountDialogError
        title="Não foi possível excluir a conta"
        state={state}
      />
      {blocking ? (
        <SoleOwnerAlert organizations={blocking} />
      ) : (
        <OrganizationsToDelete organizations={organizationsToDelete} />
      )}
      <FormField
        id={fieldId}
        label="Senha"
        name="password"
        type="password"
        autoComplete="current-password"
        maxLength={PASSWORD_MAX_LENGTH}
        error={state.passwordError}
      />
      {/* With no fill, and the destructive surface at 10% in the dark theme,
          as the footer of the alert dialog: the muted fill and the 20% of
          the Button darken the text of the action below AA. */}
      <DialogFooter className="bg-transparent">
        <DialogClose render={<Button variant="outline" size="lg" />}>
          Voltar
        </DialogClose>
        <Button
          type="submit"
          variant="destructive"
          size="lg"
          className="dark:bg-destructive/10"
          disabled={pending || !!blocking}
        >
          {pending && <Spinner />}
          Excluir conta
        </Button>
      </DialogFooter>
    </form>
  );
}

/**
 * "Excluir conta" and the dialog that deletes the account, with its
 * password, listing the organizations that go with it. A refusal stays in
 * the dialog; a success goes to the login.
 */
export function DeleteAccount({
  organizationsToDelete,
}: {
  organizationsToDelete: PreviewOrganization[];
}) {
  return (
    <Dialog>
      <DialogTrigger render={<Button variant="destructive" size="lg" />}>
        Excluir conta
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Excluir a sua conta?</DialogTitle>
          <DialogDescription>
            A sua conta e os dados dela serão apagados para sempre. Não dá para
            desfazer.
          </DialogDescription>
        </DialogHeader>
        <DeleteAccountForm organizationsToDelete={organizationsToDelete} />
      </DialogContent>
    </Dialog>
  );
}
