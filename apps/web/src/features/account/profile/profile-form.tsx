'use client';

import { useActionState, useId, useRef } from 'react';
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
import { ACCOUNT_NAME_LIMITS } from '@/lib/form/account-name';
import { useFieldChecks } from '@/lib/form/use-field-checks';
import { useFieldValue } from '@/lib/form/use-field-value';
import { saveProfileAction } from './actions';
import {
  initialProfileState,
  PROFILE_FIELDS,
  PROFILE_LABELS,
  PROFILE_MESSAGES,
} from './profile-form-state';

/**
 * The cards of the profile: Nome, with the form of the name of the account,
 * empty without one, and Email, out of the form, with the email only to
 * read and no footer. Save waits for a change of the name, once the
 * page is hydrated: in the HTML of the server it is enabled, so the form
 * works without JavaScript. The success is the notice of the page, after
 * the redirect.
 */
export function ProfileForm({
  name,
  email,
}: {
  name: string | null;
  email: string;
}) {
  const saved = name ?? '';
  const [state, formAction, pending] = useActionState(
    saveProfileAction,
    initialProfileState(saved),
  );
  const { alertRef, alertLinks, handleSubmit, fieldProps } = useFieldChecks({
    state,
    fields: PROFILE_FIELDS,
    labels: PROFILE_LABELS,
    messages: PROFILE_MESSAGES,
  });
  const field = useRef<HTMLInputElement>(null);
  const unchanged = useFieldValue(field) === saved;
  const emailId = useId();

  return (
    <>
      <SettingsCard title="Nome">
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
                fieldsTitle="Corrija o campo para salvar o perfil"
                links={alertLinks}
              >
                {state.formError && (
                  <>
                    <AlertTitle>Não foi possível salvar o perfil</AlertTitle>
                    <AlertDescription>{state.formError}</AlertDescription>
                  </>
                )}
              </FormAlert>

              <FormField
                {...fieldProps('name')}
                {...ACCOUNT_NAME_LIMITS}
                autoComplete="name"
                defaultValue={state.values.name}
                ref={field}
              />
            </FieldGroup>
          </SettingsCardContent>
          <SettingsCardFooter>
            <Button
              type="submit"
              size="lg"
              className="w-40"
              disabled={pending || unchanged}
            >
              {pending && <Spinner />}
              Salvar
            </Button>
          </SettingsCardFooter>
        </form>
      </SettingsCard>

      <SettingsCard title="Email">
        <SettingsCardContent>
          {/* Only to read: out of the form, and not a field it checks. */}
          <FormField
            id={emailId}
            label="Email"
            type="email"
            value={email}
            description="Ainda não é possível trocar o email."
            disabled
            readOnly
          />
        </SettingsCardContent>
      </SettingsCard>
    </>
  );
}
