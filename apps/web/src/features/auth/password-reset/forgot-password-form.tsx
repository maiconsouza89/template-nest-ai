'use client';

import { CircleCheckIcon } from 'lucide-react';
import { useActionState } from 'react';
import { FormAlert } from '@/components/form/form-alert';
import { FormField } from '@/components/form/form-field';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import { useFieldChecks } from '@/lib/form/use-field-checks';
import { AUTH_ACTION_CLASS } from '../auth-page';
import { requestPasswordReset } from './actions';
import {
  FORGOT_PASSWORD_FIELDS,
  FORGOT_PASSWORD_LABELS,
  FORGOT_PASSWORD_MESSAGES,
  INITIAL_FORGOT_PASSWORD_STATE,
} from './password-reset-form-state';

export function ForgotPasswordForm() {
  const [state, formAction, pending] = useActionState(
    requestPasswordReset,
    INITIAL_FORGOT_PASSWORD_STATE,
  );
  const { alertRef, alertLinks, handleSubmit, fieldProps } = useFieldChecks({
    state,
    fields: FORGOT_PASSWORD_FIELDS,
    labels: FORGOT_PASSWORD_LABELS,
    messages: FORGOT_PASSWORD_MESSAGES,
  });

  return (
    <form action={formAction} onSubmit={handleSubmit} noValidate>
      <FieldGroup>
        {/* Not next to the errors of a new attempt the browser stopped. */}
        {state.sent && alertLinks.length === 0 && (
          <Alert role="status">
            <CircleCheckIcon />
            <AlertTitle>
              Se houver uma conta com esse email, enviamos um link para
              redefinir a senha
            </AlertTitle>
          </Alert>
        )}
        <FormAlert
          ref={alertRef}
          fieldsTitle="Corrija os campos para pedir o link"
          links={alertLinks}
        >
          {state.formError && (
            <>
              <AlertTitle>Não foi possível pedir o link</AlertTitle>
              <AlertDescription>{state.formError}</AlertDescription>
            </>
          )}
        </FormAlert>

        <FormField
          {...fieldProps('email')}
          type="email"
          autoComplete="email"
          maxLength={254}
          defaultValue={state.values.email}
        />

        <Button type="submit" className={AUTH_ACTION_CLASS} disabled={pending}>
          {pending && <Spinner />}
          Enviar link
        </Button>
      </FieldGroup>
    </form>
  );
}
