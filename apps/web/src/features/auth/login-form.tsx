'use client';

import { Suspense, useActionState, useEffect, useRef, useState } from 'react';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import {
  Field,
  FieldError,
  FieldGroup,
  FieldLabel,
} from '@/components/ui/field';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { login } from './actions';
import {
  type FieldMessages,
  INITIAL_LOGIN_STATE,
  LOGIN_FIELDS,
  LOGIN_LABELS,
  LOGIN_MESSAGES,
  type LoginField,
  type LoginFieldErrors,
} from './login-form-state';
import { NextInput } from './next-input';

/**
 * The message of a field, read from the validation the browser already
 * does with the attributes of the input. `undefined` when it is valid.
 */
function checkField(input: HTMLInputElement): string | undefined {
  if (input.validity.valid) return undefined;
  const messages: FieldMessages = LOGIN_MESSAGES[input.name as LoginField];
  return input.validity.valueMissing
    ? messages.missing
    : (messages.invalid ?? messages.missing);
}

export function LoginForm() {
  const [state, formAction, pending] = useActionState(
    login,
    INITIAL_LOGIN_STATE,
  );
  // What the browser checked since the last answer of the server: a field
  // listed here shows this result, even when it is "no error".
  const [checked, setChecked] = useState<LoginFieldErrors>({});
  // The attempts to submit the browser stopped since that answer: the alert
  // only lists the fields after one.
  const [attempts, setAttempts] = useState(0);
  const [answered, setAnswered] = useState(state);
  if (answered !== state) {
    // A new answer of the server replaces what the browser had checked.
    setAnswered(state);
    setChecked({});
    setAttempts(0);
  }

  const fieldErrors: LoginFieldErrors = { ...state.fieldErrors, ...checked };
  const invalidFields = LOGIN_FIELDS.filter((field) => fieldErrors[field]);
  const listsFields =
    (attempts > 0 || state.fieldErrors !== undefined) &&
    invalidFields.length > 0;

  const alertRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    // After each attempt, in the browser or answered by the server: the
    // alert, when there is one, is where a screen reader starts.
    alertRef.current?.focus();
  }, [state, attempts]);

  function handleBlur(event: React.FocusEvent<HTMLInputElement>) {
    const input = event.currentTarget;
    // The value the server answered about: its error stays, the browser may
    // accept what the API refuses.
    if (input.value === input.defaultValue) return;
    // An empty field is only an error when the form is submitted.
    const message = input.value === '' ? undefined : checkField(input);
    setChecked((current) => ({ ...current, [input.name]: message }));
  }

  function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    const errors: LoginFieldErrors = {};
    for (const field of LOGIN_FIELDS) {
      const input = event.currentTarget.elements.namedItem(field);
      errors[field] =
        input instanceof HTMLInputElement ? checkField(input) : undefined;
    }
    if (!LOGIN_FIELDS.some((field) => errors[field])) return;
    // Nothing goes to the server while the browser sees an invalid field.
    event.preventDefault();
    setChecked(errors);
    setAttempts((count) => count + 1);
  }

  const fieldProps = (field: LoginField) => ({
    id: field,
    name: field,
    required: true,
    'aria-invalid': fieldErrors[field] ? true : undefined,
    'aria-describedby': fieldErrors[field] ? `${field}-error` : undefined,
    onBlur: handleBlur,
  });

  return (
    // `noValidate`: the errors are shown by the form, not in the bubbles of
    // the browser, whose validation is still what `checkField` reads.
    <form action={formAction} onSubmit={handleSubmit} noValidate>
      <FieldGroup>
        {(state.formError || listsFields) && (
          <Alert ref={alertRef} tabIndex={-1} variant="destructive">
            {listsFields ? (
              <>
                <AlertTitle>Corrija os campos para entrar</AlertTitle>
                <AlertDescription>
                  <ul>
                    {invalidFields.map((field) => (
                      <li key={field}>
                        <a href={`#${field}`}>
                          {LOGIN_LABELS[field]}: {fieldErrors[field]}
                        </a>
                      </li>
                    ))}
                  </ul>
                </AlertDescription>
              </>
            ) : (
              <>
                <AlertTitle>Não foi possível entrar</AlertTitle>
                <AlertDescription>{state.formError}</AlertDescription>
              </>
            )}
          </Alert>
        )}

        <Suspense fallback={null}>
          <NextInput />
        </Suspense>

        <Field data-invalid={!!fieldErrors.email}>
          <FieldLabel htmlFor="email">{LOGIN_LABELS.email}</FieldLabel>
          <Input
            {...fieldProps('email')}
            type="email"
            autoComplete="email"
            maxLength={254}
            defaultValue={state.values.email}
          />
          {fieldErrors.email && (
            <FieldError id="email-error">{fieldErrors.email}</FieldError>
          )}
        </Field>

        <Field data-invalid={!!fieldErrors.password}>
          <FieldLabel htmlFor="password">{LOGIN_LABELS.password}</FieldLabel>
          <Input
            {...fieldProps('password')}
            type="password"
            autoComplete="current-password"
            maxLength={1024}
          />
          {fieldErrors.password && (
            <FieldError id="password-error">{fieldErrors.password}</FieldError>
          )}
        </Field>

        <Button type="submit" disabled={pending}>
          {pending && <Spinner />}
          Entrar
        </Button>
      </FieldGroup>
    </form>
  );
}
