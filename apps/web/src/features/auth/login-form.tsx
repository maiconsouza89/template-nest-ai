'use client';

import Link from 'next/link';
import { Suspense, useActionState } from 'react';
import { AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import { login } from './actions';
import { EmailFromQuery } from './email-from-query';
import { FormAlert } from './form-alert';
import { FormField } from './form-field';
import {
  INITIAL_LOGIN_STATE,
  LOGIN_FIELDS,
  LOGIN_LABELS,
  LOGIN_MESSAGES,
} from './login-form-state';
import { NextInput } from './next-input';
import { useFieldChecks } from './use-field-checks';

export function LoginForm() {
  const [state, formAction, pending] = useActionState(
    login,
    INITIAL_LOGIN_STATE,
  );
  const { alertRef, alertLinks, handleSubmit, fieldProps } = useFieldChecks({
    state,
    fields: LOGIN_FIELDS,
    labels: LOGIN_LABELS,
    messages: LOGIN_MESSAGES,
  });

  return (
    <form action={formAction} onSubmit={handleSubmit} noValidate>
      <FieldGroup>
        <FormAlert
          ref={alertRef}
          fieldsTitle="Corrija os campos para entrar"
          links={alertLinks}
        >
          {state.formError && (
            <>
              <AlertTitle>Não foi possível entrar</AlertTitle>
              <AlertDescription>{state.formError}</AlertDescription>
            </>
          )}
        </FormAlert>

        <Suspense fallback={null}>
          <NextInput />
          <EmailFromQuery inputId={fieldProps('email').id} />
        </Suspense>

        <FormField
          {...fieldProps('email')}
          type="email"
          autoComplete="email"
          maxLength={254}
          defaultValue={state.values.email}
        />
        <FormField
          {...fieldProps('password')}
          type="password"
          autoComplete="current-password"
          maxLength={1024}
        />
        <Link
          href="/forgot-password"
          className="text-sm underline underline-offset-4"
        >
          Esqueci a senha
        </Link>

        <Button type="submit" disabled={pending}>
          {pending && <Spinner />}
          Entrar
        </Button>
      </FieldGroup>
    </form>
  );
}
