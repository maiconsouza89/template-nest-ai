'use client';

import { useActionState } from 'react';
import { FormAlert } from '@/components/form/form-alert';
import { FormField } from '@/components/form/form-field';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import { useFieldChecks } from '@/lib/form/use-field-checks';
import { organizationStepAction } from './actions';
import { STEP_ACTION_CLASS } from './step-class';
import {
  ORGANIZATION_STEP_FIELDS,
  ORGANIZATION_STEP_LABELS,
  ORGANIZATION_STEP_LIMITS,
  ORGANIZATION_STEP_MESSAGES,
} from './step-fields';
import { StepFormError } from './step-form-error';

/**
 * The step Organização: the name of the organization in its field, and
 * Continuar, which renames it and goes to the step Convites. No Voltar nor
 * Pular por agora: it is the first step, as the frame.
 */
export function OrganizationStepForm({
  organization,
}: {
  organization: { id: string; name: string };
}) {
  const [state, formAction, pending] = useActionState(organizationStepAction, {
    values: { name: organization.name },
  });
  const { alertRef, alertLinks, handleSubmit, fieldProps } = useFieldChecks({
    state,
    fields: ORGANIZATION_STEP_FIELDS,
    labels: ORGANIZATION_STEP_LABELS,
    messages: ORGANIZATION_STEP_MESSAGES,
  });

  return (
    <form action={formAction} onSubmit={handleSubmit} noValidate>
      <input type="hidden" name="organizationId" value={organization.id} />
      <FieldGroup>
        <FormAlert
          ref={alertRef}
          fieldsTitle="Corrija o campo para continuar"
          links={alertLinks}
        >
          {state.formError && (
            <StepFormError
              title="Não foi possível salvar o nome"
              state={state}
            />
          )}
        </FormAlert>
        <FormField
          {...fieldProps('name')}
          {...ORGANIZATION_STEP_LIMITS.name}
          autoComplete="organization"
          defaultValue={state.values.name}
        />
        <Button type="submit" className={STEP_ACTION_CLASS} disabled={pending}>
          {pending && <Spinner />}
          Continuar
        </Button>
      </FieldGroup>
    </form>
  );
}
