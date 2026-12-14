'use client';

import { useActionState } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import type { AcceptInvitationState } from './accept-invitation-state';
import { ACTION_CLASS } from './action-class';
import { acceptInvitation } from './actions';

const INITIAL_STATE: AcceptInvitationState = { status: 'idle' };

/**
 * The button that accepts the invitation of `token` with the account of
 * the session. Rendering it calls nothing.
 */
export function AcceptInvitationForm({ token }: { token: string }) {
  const [state, formAction, pending] = useActionState(
    acceptInvitation,
    INITIAL_STATE,
  );

  return (
    <form action={formAction} className="flex flex-col gap-6">
      {state.status === 'failed' && (
        <Alert variant="destructive">
          <AlertTitle>Não foi possível aceitar o convite</AlertTitle>
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      )}
      <input type="hidden" name="token" value={token} />
      <Button type="submit" className={ACTION_CLASS} disabled={pending}>
        {pending && <Spinner />}
        Aceitar convite
      </Button>
    </form>
  );
}
