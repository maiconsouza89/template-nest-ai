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
import { endSessionAction } from './actions';

/**
 * "Encerrar" of the row of a session of another browser, called `label`,
 * and the alert dialog that ends it. A refusal stays in the dialog; a
 * success shows the tab again, which closes it.
 */
export function EndSession({
  sessionId,
  label,
}: {
  sessionId: string;
  label: string;
}) {
  const [state, formAction, pending] = useActionState(
    endSessionAction,
    INITIAL_ACCOUNT_DIALOG_STATE,
  );
  return (
    <AlertDialog>
      <AlertDialogTrigger
        render={<Button variant="outline" className="min-w-40 max-md:h-11" />}
      >
        Encerrar
      </AlertDialogTrigger>
      <AlertDialogContent>
        <AlertDialogHeader>
          <AlertDialogTitle>{`Encerrar a sessão do ${label}?`}</AlertDialogTitle>
          <AlertDialogDescription>
            {`O ${label} volta para o login na próxima página que abrir.`}
          </AlertDialogDescription>
        </AlertDialogHeader>
        <AccountDialogError
          title="Não foi possível encerrar a sessão"
          state={state}
        />
        <form action={formAction} className="contents">
          <input type="hidden" name="sessionId" value={sessionId} />
          <AlertDialogFooter>
            <AlertDialogCancel size="lg">Voltar</AlertDialogCancel>
            <AlertDialogAction
              type="submit"
              variant="destructive"
              size="lg"
              disabled={pending}
            >
              {pending && <Spinner />}
              Encerrar sessão
            </AlertDialogAction>
          </AlertDialogFooter>
        </form>
      </AlertDialogContent>
    </AlertDialog>
  );
}
