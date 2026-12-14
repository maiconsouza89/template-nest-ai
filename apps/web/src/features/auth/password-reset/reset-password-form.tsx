'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { FormAlert } from '@/components/form/form-alert';
import { FormField } from '@/components/form/form-field';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import { useFieldChecks } from '@/lib/form/use-field-checks';
import { AUTH_ACTION_CLASS } from '../auth-page';
import { resetPassword } from './actions';
import {
  RESET_PASSWORD_FIELDS,
  RESET_PASSWORD_LABELS,
  RESET_PASSWORD_LIMITS,
  RESET_PASSWORD_MESSAGES,
} from './password-reset-form-state';

/**
 * The form that sets a new password with the `token` of the link of the
 * reset email. A link with no token shows at once that it is of no use.
 */
export function ResetPasswordForm({ token }: { token: string }) {
  const [state, formAction, pending] = useActionState(resetPassword, {
    values: {},
    invalidLink: token === '',
  });
  const { alertRef, alertLinks, handleSubmit, fieldProps } = useFieldChecks({
    state,
    fields: RESET_PASSWORD_FIELDS,
    labels: RESET_PASSWORD_LABELS,
    messages: RESET_PASSWORD_MESSAGES,
  });

  if (state.invalidLink) {
    return (
      <Alert variant="destructive">
        <AlertTitle>Este link não vale mais</AlertTitle>
        <AlertDescription>
          <p>
            O link já foi usado, venceu ou foi trocado por um mais novo.{' '}
            <Link href="/forgot-password">Pedir outro link</Link>
          </p>
        </AlertDescription>
      </Alert>
    );
  }
  return (
    <form action={formAction} onSubmit={handleSubmit} noValidate>
      <FieldGroup>
        <FormAlert
          ref={alertRef}
          fieldsTitle="Corrija os campos para trocar a senha"
          links={alertLinks}
        >
          {state.formError && (
            <>
              <AlertTitle>Não foi possível trocar a senha</AlertTitle>
              <AlertDescription>{state.formError}</AlertDescription>
            </>
          )}
        </FormAlert>

        <input type="hidden" name="token" value={token} />
        <FormField
          {...fieldProps('password')}
          {...RESET_PASSWORD_LIMITS.password}
          type="password"
          autoComplete="new-password"
          description="De 12 a 128 caracteres."
        />
        <FormField
          {...fieldProps('passwordConfirmation')}
          {...RESET_PASSWORD_LIMITS.passwordConfirmation}
          type="password"
          autoComplete="new-password"
        />

        <Button type="submit" className={AUTH_ACTION_CLASS} disabled={pending}>
          {pending && <Spinner />}
          Trocar senha
        </Button>
      </FieldGroup>
    </form>
  );
}
