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
import { invitationPath } from '@/lib/navigation';
import { loginPath } from '@/lib/session/safe-next';
import { AUTH_ACTION_CLASS } from '../auth-page';
import { registerFromInvitation } from './actions';
import {
  INITIAL_INVITATION_REGISTER_STATE,
  INVITATION_REGISTER_FIELDS,
  REGISTER_LABELS,
  REGISTER_LIMITS,
  REGISTER_MESSAGES,
} from './register-form-state';

interface InvitationRegisterFormProps {
  /** The token of the invitation, from the link. */
  token: string;
  /** The email of the invitation: the one of the account. */
  email: string;
  organizationName: string;
}

/**
 * The sign-up from an invitation: the name, the email of the invitation,
 * which cannot be changed, and a password. No organization: the account
 * joins the one of the invitation.
 */
export function InvitationRegisterForm({
  token,
  email,
  organizationName,
}: InvitationRegisterFormProps) {
  const [state, formAction, pending] = useActionState(
    registerFromInvitation,
    INITIAL_INVITATION_REGISTER_STATE,
  );
  const { alertRef, alertLinks, handleSubmit, fieldProps } = useFieldChecks({
    state,
    fields: INVITATION_REGISTER_FIELDS,
    labels: REGISTER_LABELS,
    messages: REGISTER_MESSAGES,
  });

  return (
    <form action={formAction} onSubmit={handleSubmit} noValidate>
      <FieldGroup>
        <p className="text-center text-sm text-muted-foreground">
          Crie sua conta para entrar na <strong>{organizationName}</strong>
        </p>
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
                    {/* The login comes back to the invitation. */}
                    <Link href={loginPath(invitationPath(token), { email })}>
                      Entrar
                    </Link>
                  </>
                )}
              </AlertDescription>
            </>
          )}
        </FormAlert>

        <input type="hidden" name="invitationToken" value={token} />
        <FormField
          {...fieldProps('name')}
          {...REGISTER_LIMITS.name}
          autoComplete="name"
          defaultValue={state.values.name}
        />
        <FormField
          {...fieldProps('email')}
          {...REGISTER_LIMITS.email}
          type="email"
          autoComplete="email"
          readOnly
          defaultValue={email}
          description="O email do convite."
        />
        <FormField
          {...fieldProps('password')}
          {...REGISTER_LIMITS.password}
          type="password"
          autoComplete="new-password"
          description="De 12 a 128 caracteres."
        />

        <Button type="submit" className={AUTH_ACTION_CLASS} disabled={pending}>
          {pending && <Spinner />}
          Criar conta
        </Button>
      </FieldGroup>
    </form>
  );
}
