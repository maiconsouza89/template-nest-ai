'use client';

import Link from 'next/link';
import { Suspense, useActionState } from 'react';
import { FormAlert } from '@/components/form/form-alert';
import { FormField } from '@/components/form/form-field';
import { NextInput } from '@/components/form/next-input';
import { AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import { useFieldChecks } from '@/lib/form/use-field-checks';
import { login } from './actions';
import { EmailFromQuery } from './email-from-query';
import {
  INITIAL_LOGIN_STATE,
  LOGIN_FIELDS,
  LOGIN_LABELS,
  LOGIN_MESSAGES,
} from './login-form-state';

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
