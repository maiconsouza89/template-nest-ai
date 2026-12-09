'use client';

import Link from 'next/link';
import { useActionState, useId } from 'react';
import { FormAlert } from '@/components/form/form-alert';
import { FormField } from '@/components/form/form-field';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import { useFieldChecks } from '@/lib/form/use-field-checks';
import { type Invitation, roleLabel } from '../organization';
import { inviteAction } from './actions';
import {
  INITIAL_INVITE_STATE,
  INVITE_FIELDS,
  INVITE_LABELS,
  INVITE_LIMITS,
  INVITE_MESSAGES,
} from './invite-form-state';

interface InviteFormProps {
  organizationId: string;
  /** The roles the viewer may invite as: the options of the list. */
  roles: readonly Invitation['role'][];
}

/** Invites an email to the organization, as one of `roles`. */
export function InviteForm({ organizationId, roles }: InviteFormProps) {
  const [state, formAction, pending] = useActionState(
    inviteAction,
    INITIAL_INVITE_STATE,
  );
  const { alertRef, alertLinks, handleSubmit, fieldProps } = useFieldChecks({
    state,
    fields: INVITE_FIELDS,
    labels: INVITE_LABELS,
    messages: INVITE_MESSAGES,
  });
  const roleId = useId();
  // The role of the last answer, when the viewer may still invite as it.
  const role = roles.includes(state.values.role)
    ? state.values.role
    : roles.at(-1);

  return (
    <form action={formAction} onSubmit={handleSubmit} noValidate>
      <input type="hidden" name="organizationId" value={organizationId} />
      <FieldGroup>
        {state.success && (
          <Alert role="status">
            <AlertDescription>{state.success}</AlertDescription>
          </Alert>
        )}
        <FormAlert
          ref={alertRef}
          fieldsTitle="Corrija os campos para convidar"
          links={alertLinks}
        >
          {state.formError && (
            <>
              <AlertTitle>Não foi possível convidar</AlertTitle>
              <AlertDescription>
                {state.formError}
                {state.unverified && (
                  <>
                    {' '}
                    <Link href="/account">Ir para a conta</Link>
                  </>
                )}
              </AlertDescription>
            </>
          )}
        </FormAlert>

        <FormField
          {...fieldProps('email')}
          {...INVITE_LIMITS.email}
          type="email"
          autoComplete="off"
          defaultValue={state.values.email}
        />
        <Field>
          <FieldLabel htmlFor={roleId}>Papel</FieldLabel>
          {/* Native: the options are few, and it works without JavaScript.
              The key makes the reset after an answer go back to its role. */}
          <select
            id={roleId}
            name="role"
            key={role}
            defaultValue={role}
            className="h-8 w-full min-w-0 rounded-lg border border-input bg-transparent px-2.5 py-1 text-base outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 md:text-sm dark:bg-input/30"
          >
            {roles.map((each) => (
              <option key={each} value={each}>
                {roleLabel(each)}
              </option>
            ))}
          </select>
        </Field>

        <Button type="submit" disabled={pending} className="self-start">
          {pending && <Spinner />}
          Convidar
        </Button>
      </FieldGroup>
    </form>
  );
}
