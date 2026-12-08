'use client';

import { CircleCheckIcon } from 'lucide-react';
import Link from 'next/link';
import { useActionState } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';
import { verifyEmail } from './actions';
import type { VerifyEmailState } from './email-verification-state';
import { ResendEmailVerification } from './resend-email-verification';

const INITIAL_STATE: VerifyEmailState = { status: 'idle' };

/**
 * The button that confirms the email of the account of `token`, and what
 * came of the click. Rendering it calls nothing.
 */
export function VerifyEmailForm({ token }: { token: string }) {
  const [state, formAction, pending] = useActionState(
    verifyEmail,
    INITIAL_STATE,
  );

  if (state.status === 'verified') {
    return (
      <Alert role="status">
        <CircleCheckIcon />
        <AlertTitle>Email confirmado</AlertTitle>
        <AlertDescription>
          {state.signedIn ? (
            <Link href="/account">Ir para a sua conta</Link>
          ) : (
            <Link href="/login">Entrar</Link>
          )}
        </AlertDescription>
      </Alert>
    );
  }
  if (state.status === 'invalid') {
    return (
      <Alert variant="destructive">
        <AlertTitle>Este link não vale mais</AlertTitle>
        <AlertDescription>
          {state.account === 'unverified' && (
            <>
              <p>Peça outro link para o email da sua conta.</p>
              <ResendEmailVerification />
            </>
          )}
          {state.account === 'verified' && (
            <p>
              O email da sua conta já está confirmado.{' '}
              <Link href="/account">Ir para a sua conta</Link>
            </p>
          )}
          {state.account === 'none' && (
            <Link href="/login">Entre para pedir outro link</Link>
          )}
        </AlertDescription>
      </Alert>
    );
  }
  return (
    <form action={formAction} className="flex flex-col gap-5">
      {state.status === 'failed' && (
        <Alert variant="destructive">
          <AlertTitle>Não foi possível confirmar o email</AlertTitle>
          <AlertDescription>{state.message}</AlertDescription>
        </Alert>
      )}
      <input type="hidden" name="token" value={token} />
      <Button type="submit" disabled={pending}>
        {pending && <Spinner />}
        Confirmar email
      </Button>
    </form>
  );
}
