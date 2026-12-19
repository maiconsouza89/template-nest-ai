'use client';

import { useActionState, useRef } from 'react';
import { FormAlert } from '@/components/form/form-alert';
import { FormField } from '@/components/form/form-field';
import {
  SettingsCardContent,
  SettingsCardFooter,
} from '@/components/layout/settings-card';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import { useFieldChecks } from '@/lib/form/use-field-checks';
import { useFieldValue } from '@/lib/form/use-field-value';
import type { Organization } from '../organization';
import { OrganizationActionError } from '../organization-action-error';
import {
  NAME_FIELDS,
  NAME_LIMITS,
  NAME_LABELS,
  NAME_MESSAGES,
} from '../organization-name';
import { renameOrganizationAction } from './actions';
import { initialRenameState } from './rename-form-state';

/**
 * The form that renames the organization, with its name in the field: the
 * content and the footer of the card Nome, which it goes in. Save
 * waits for a change of the name, once the page is hydrated: in the HTML of
 * the server it is enabled, so the form works without JavaScript. The
 * success is the notice of the page, after the redirect.
 */
export function RenameOrganizationForm({
  organization,
}: {
  organization: Organization;
}) {
  const [state, formAction, pending] = useActionState(
    renameOrganizationAction,
    initialRenameState(organization.name),
  );
  const { alertRef, alertLinks, handleSubmit, fieldProps } = useFieldChecks({
    state,
    fields: NAME_FIELDS,
    labels: NAME_LABELS,
    messages: NAME_MESSAGES,
  });
  const field = useRef<HTMLInputElement>(null);
  const unchanged = useFieldValue(field) === organization.name;

  return (
    <form
      action={formAction}
      onSubmit={handleSubmit}
      noValidate
      className="contents"
    >
      <input type="hidden" name="organizationId" value={organization.id} />
      <SettingsCardContent>
        <FieldGroup>
          <FormAlert
            ref={alertRef}
            fieldsTitle="Corrija o campo para salvar o nome"
            links={alertLinks}
          >
            {state.formError && (
              <OrganizationActionError
                title="Não foi possível salvar o nome"
                state={state}
              />
            )}
          </FormAlert>

          <FormField
            {...fieldProps('name')}
            {...NAME_LIMITS.name}
            autoComplete="organization"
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
  );
}
