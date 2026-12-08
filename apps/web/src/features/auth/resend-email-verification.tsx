'use client';

import { useActionState } from 'react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { resendEmailVerification } from './actions';
import type { ResendVerificationState } from './email-verification-state';

const INITIAL_STATE: ResendVerificationState = { status: 'idle' };

/**
 * The button that asks for another verification link, for the account of
 * the session, and what came of it. It goes inside an alert.
 */
export function ResendEmailVerification() {
  const [state, formAction, pending] = useActionState(
    resendEmailVerification,
    INITIAL_STATE,
  );

  if (state.status === 'sent') {
    return <p role="status">Enviamos um novo link para o seu email.</p>;
  }
  return (
    <form
      action={formAction}
      // Not the muted text of the alert: the button would look disabled.
      className="flex flex-col items-start gap-2 text-foreground"
    >
      {state.status === 'failed' && <p role="alert">{state.message}</p>}
      <Button type="submit" variant="outline" size="sm" disabled={pending}>
        {pending && <Spinner />}
        Reenviar
      </Button>
    </form>
  );
}
