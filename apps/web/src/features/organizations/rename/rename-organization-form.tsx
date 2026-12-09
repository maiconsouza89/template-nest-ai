'use client';

import { CircleCheckIcon } from 'lucide-react';
import { useActionState } from 'react';
import { FormAlert } from '@/components/form/form-alert';
import { FormField } from '@/components/form/form-field';
import { Alert, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import { useFieldChecks } from '@/lib/form/use-field-checks';
import type { Organization } from '../organization';
import { OrganizationActionError } from '../organization-action-error';
import {
  NAME_FIELDS,
  NAME_LABELS,
  NAME_LIMITS,
  NAME_MESSAGES,
} from '../organization-name';
import { renameOrganizationAction } from './actions';
import { initialRenameState } from './rename-form-state';

/** The form that renames the organization, with its name in the field. */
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

  return (
    <form action={formAction} onSubmit={handleSubmit} noValidate>
      <input type="hidden" name="organizationId" value={organization.id} />
      <FieldGroup>
        {/* Not next to the errors of a new attempt the browser stopped. */}
        {state.success && alertLinks.length === 0 && (
          <Alert role="status">
            <CircleCheckIcon />
            <AlertTitle>{state.success}</AlertTitle>
          </Alert>
        )}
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
        />

        <Button type="submit" className="self-start" disabled={pending}>
          {pending && <Spinner />}
          Salvar nome
        </Button>
      </FieldGroup>
    </form>
  );
}
