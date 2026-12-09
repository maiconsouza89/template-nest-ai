'use client';

import { useActionState } from 'react';
import { FormAlert } from '@/components/form/form-alert';
import { FormField } from '@/components/form/form-field';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import { useFieldChecks } from '@/lib/form/use-field-checks';
import { OrganizationActionError } from '../organization-action-error';
import {
  NAME_FIELDS,
  NAME_LABELS,
  NAME_LIMITS,
  NAME_MESSAGES,
} from '../organization-name';
import { createOrganizationAction } from './actions';
import { initialCreateState } from './create-form-state';

/**
 * The form that creates an organization. The success goes to the page of
 * the organization: no alert of it here.
 */
export function CreateOrganizationForm() {
  const [state, formAction, pending] = useActionState(
    createOrganizationAction,
    initialCreateState,
  );
  const { alertRef, alertLinks, handleSubmit, fieldProps } = useFieldChecks({
    state,
    fields: NAME_FIELDS,
    labels: NAME_LABELS,
    messages: NAME_MESSAGES,
  });

  return (
    <form action={formAction} onSubmit={handleSubmit} noValidate>
      <FieldGroup>
        <FormAlert
          ref={alertRef}
          fieldsTitle="Corrija o campo para criar a organização"
          links={alertLinks}
        >
          {state.formError && (
            <OrganizationActionError
              title="Não foi possível criar a organização"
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
          Criar organização
        </Button>
      </FieldGroup>
    </form>
  );
}
