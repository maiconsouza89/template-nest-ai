'use client';

import { useActionState } from 'react';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { AUTH_ACTION_CLASS } from '../auth-page';
import { resendEmailVerification } from './actions';
import type { ResendVerificationState } from './email-verification-state';

const INITIAL_STATE: ResendVerificationState = { status: 'idle' };

// The look of each place of the button.
const LOOKS = {
  'in-alert': {
    // Not the muted text of the alert: the button would look disabled.
    form: 'flex flex-col items-start gap-2 text-foreground',
    size: 'sm',
    button: undefined,
    sent: undefined,
  },
  'below-alert': {
    form: 'flex flex-col items-center gap-2 text-center',
    size: 'default',
    button: AUTH_ACTION_CLASS,
    sent: 'text-center',
  },
} as const;

/**
 * The button that asks for another verification link, for the account of
 * the session, and what came of it. It goes inside an alert or, with
 * `placement="below-alert"`, on its own under one, centered.
 */
export function ResendEmailVerification({
  placement = 'in-alert',
}: {
  placement?: 'in-alert' | 'below-alert';
}) {
  const look = LOOKS[placement];
  const [state, formAction, pending] = useActionState(
    resendEmailVerification,
    INITIAL_STATE,
  );

  if (state.status === 'sent') {
    return (
      <p role="status" className={look.sent}>
        Enviamos um novo link para o seu email.
      </p>
    );
  }
  return (
    <form action={formAction} className={look.form}>
      {state.status === 'failed' && <p role="alert">{state.message}</p>}
      <Button
        type="submit"
        variant="outline"
        size={look.size}
        className={look.button}
        disabled={pending}
      >
        {pending && <Spinner />}
        Reenviar
      </Button>
    </form>
  );
}
