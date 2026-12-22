'use client';

import { useActionState } from 'react';
import { FormAlert } from '@/components/form/form-alert';
import { FormField } from '@/components/form/form-field';
import {
  SettingsCard,
  SettingsCardContent,
  SettingsCardFooter,
} from '@/components/layout/settings-card';
import { AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import { useFieldChecks } from '@/lib/form/use-field-checks';
import { changePasswordAction } from './actions';
import {
  CHANGE_PASSWORD_FIELDS,
  CHANGE_PASSWORD_LABELS,
  CHANGE_PASSWORD_LIMITS,
  CHANGE_PASSWORD_MESSAGES,
  INITIAL_CHANGE_PASSWORD_STATE,
} from './change-password-form-state';

/**
 * The card Senha, with the form that changes the password of the account,
 * with the current one, around its content and its footer. Works without
 * JavaScript. The success is the notice of the page, after
 * the redirect.
 */
export function ChangePasswordForm() {
  const [state, formAction, pending] = useActionState(
    changePasswordAction,
    INITIAL_CHANGE_PASSWORD_STATE,
  );
  const { alertRef, alertLinks, handleSubmit, fieldProps } = useFieldChecks({
    state,
    fields: CHANGE_PASSWORD_FIELDS,
    labels: CHANGE_PASSWORD_LABELS,
    messages: CHANGE_PASSWORD_MESSAGES,
  });

  return (
    <SettingsCard title="Senha">
      <form
        action={formAction}
        onSubmit={handleSubmit}
        noValidate
        className="contents"
      >
        <SettingsCardContent>
          <FieldGroup>
            <FormAlert
              ref={alertRef}
              fieldsTitle="Corrija os campos para alterar a senha"
              links={alertLinks}
            >
              {state.formError && (
                <>
                  <AlertTitle>Não foi possível alterar a senha</AlertTitle>
                  <AlertDescription>{state.formError}</AlertDescription>
                </>
              )}
            </FormAlert>

            <FormField
              {...fieldProps('currentPassword')}
              {...CHANGE_PASSWORD_LIMITS.currentPassword}
              type="password"
              autoComplete="current-password"
            />
            <FormField
              {...fieldProps('newPassword')}
              {...CHANGE_PASSWORD_LIMITS.newPassword}
              type="password"
              autoComplete="new-password"
              description="De 12 a 128 caracteres."
            />
            <FormField
              {...fieldProps('newPasswordConfirmation')}
              {...CHANGE_PASSWORD_LIMITS.newPasswordConfirmation}
              type="password"
              autoComplete="new-password"
            />
          </FieldGroup>
        </SettingsCardContent>
        <SettingsCardFooter>
          {/* Enabled in the HTML of the server: the form works without JavaScript. */}
          <Button type="submit" size="lg" className="w-40" disabled={pending}>
            {pending && <Spinner />}
            Alterar senha
          </Button>
        </SettingsCardFooter>
      </form>
    </SettingsCard>
  );
}
