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
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import {
  AccountDialogError,
  INITIAL_ACCOUNT_DIALOG_STATE,
} from '../account-dialog-error';
import { endOtherSessionsAction } from './actions';

/**
 * "Encerrar as outras", over the list, and the alert dialog that ends
 * every session but this one. A refusal stays in the dialog; a success
 * shows the tab again, which closes it.
 */
export function EndOtherSessions() {
  const [state, formAction, pending] = useActionState(
    endOtherSessionsAction,
    INITIAL_ACCOUNT_DIALOG_STATE,
  );
  return (
    <AlertDialog>
      <AlertDialogTrigger
        render={<Button variant="outline" className="min-w-40" />}
      >
        Encerrar as outras
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>Encerrar as outras sessões?</AlertDialogTitle>
          <AlertDialogDescription>
            Os outros navegadores voltam para o login na próxima página que
            abrirem. Esta sessão continua.
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AccountDialogError
          title="Não foi possível encerrar as outras sessões"
          state={state}
        />
        <form action={formAction} className="contents">
          <AlertDialogFooter>
            <AlertDialogCancel size="lg">Voltar</AlertDialogCancel>
            <AlertDialogAction
              type="submit"
              variant="destructive"
              size="lg"
              disabled={pending}
            >
              {pending && <Spinner />}
              Encerrar as outras
            </AlertDialogAction>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
