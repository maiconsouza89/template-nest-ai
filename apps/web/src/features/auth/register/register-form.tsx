'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { FormAlert } from '@/components/form/form-alert';
import { FormField } from '@/components/form/form-field';
import { AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import { useFieldChecks } from '@/lib/form/use-field-checks';
import { AUTH_ACTION_CLASS } from '../auth-page';
import { register } from './actions';
import {
  INITIAL_REGISTER_STATE,
  REGISTER_FIELDS,
  REGISTER_LABELS,
  REGISTER_LIMITS,
  REGISTER_MESSAGES,
} from './register-form-state';

export function RegisterForm() {
  const [state, formAction, pending] = useActionState(
    register,
    INITIAL_REGISTER_STATE,
  );
  const { alertRef, alertLinks, handleSubmit, fieldProps } = useFieldChecks({
    state,
    fields: REGISTER_FIELDS,
    labels: REGISTER_LABELS,
    messages: REGISTER_MESSAGES,
  });

  return (
    <form action={formAction} onSubmit={handleSubmit} noValidate>
      <FieldGroup>
        <FormAlert
          ref={alertRef}
          fieldsTitle="Corrija os campos para criar a conta"
          links={alertLinks}
        >
          {state.formError && (
            <>
              <AlertTitle>Não foi possível criar a conta</AlertTitle>
              <AlertDescription>
                {state.formError}
                {state.emailTaken && (
                  <>
                    {' '}
                    <Link href="/login">Entrar</Link> ou{' '}
                    <Link href="/forgot-password">Esqueci a senha</Link>
                  </>
                )}
              </AlertDescription>
            </>
          )}
        </FormAlert>

        <FormField
          {...fieldProps('email')}
          {...REGISTER_LIMITS.email}
          type="email"
          autoComplete="email"
          defaultValue={state.values.email}
        />
        <FormField
          {...fieldProps('password')}
          {...REGISTER_LIMITS.password}
          type="password"
          autoComplete="new-password"
          description="De 12 a 128 caracteres."
        />
        <FormField
          {...fieldProps('organizationName')}
          {...REGISTER_LIMITS.organizationName}
          autoComplete="organization"
          description="A organização criada com a sua conta."
          defaultValue={state.values.organizationName}
        />

        <Button type="submit" className={AUTH_ACTION_CLASS} disabled={pending}>
          {pending && <Spinner />}
          Criar conta
        </Button>
      </FieldGroup>
    </form>
  );
}
