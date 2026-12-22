'use client';

import { useActionState } from 'react';
import { FieldSelect } from '@/components/form/field-select';
import { FormAlert } from '@/components/form/form-alert';
import { FormTextarea } from '@/components/form/form-textarea';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import { useFieldChecks } from '@/lib/form/use-field-checks';
import { gettingStartedPath } from '@/lib/navigation';
import { invitationsStepAction } from './actions';
import { STEP_ACTION_CLASS } from './step-class';
import {
  INVITATION_ROLE_LABELS,
  INVITATION_ROLES,
  type InvitationsStepState,
  INVITATIONS_STEP_FIELDS,
  INVITATIONS_STEP_LABELS,
  INVITATIONS_STEP_MESSAGES,
  MAX_INVITATIONS,
} from './step-fields';
import { StepFormError } from './step-form-error';
import { StepLinks } from './step-links';

const INITIAL_STATE: InvitationsStepState = {
  values: { emails: '', role: 'member' },
};

const ROLE_ITEMS = INVITATION_ROLES.map((role) => ({
  value: role,
  label: INVITATION_ROLE_LABELS[role],
}));

/**
 * The step Convites: the emails, the role, Membro at first, as the dialog
 * Convidar, and Enviar convites, which invites each and goes to the step
 * Primeira tarefa. Voltar goes to the step Organização; Pular por agora, to
 * the step Primeira tarefa, sending nothing.
 */
export function InvitationsStepForm({
  organizationId,
}: {
  organizationId: string;
}) {
  const [state, formAction, pending] = useActionState(
    invitationsStepAction,
    INITIAL_STATE,
  );
  const { alertRef, alertLinks, handleSubmit, fieldProps } = useFieldChecks({
    state,
    fields: INVITATIONS_STEP_FIELDS,
    labels: INVITATIONS_STEP_LABELS,
    messages: INVITATIONS_STEP_MESSAGES,
  });
  const emails = fieldProps('emails');

  return (
    <form action={formAction} onSubmit={handleSubmit} noValidate>
      <input type="hidden" name="organizationId" value={organizationId} />
      <FieldGroup>
        <FormAlert
          ref={alertRef}
          fieldsTitle="Corrija o campo para enviar os convites"
          links={alertLinks}
        >
          {state.formError && (
            <StepFormError title="Não foi possível convidar" state={state} />
          )}
        </FormAlert>
        <FormTextarea
          {...emails}
          // The emails the API refused, until the browser checks the field.
          error={emails.error ?? state.notInvited}
          description={`Até ${MAX_INVITATIONS} emails, separados por vírgula ou por linha.`}
          autoComplete="off"
          defaultValue={state.values.emails}
        />
        <FieldSelect
          // The reset of the form after an answer goes back to the role sent.
          key={state.values.role}
          label="Papel"
          name="role"
          defaultValue={state.values.role}
          items={ROLE_ITEMS}
        />
        <Button type="submit" className={STEP_ACTION_CLASS} disabled={pending}>
          {pending && <Spinner />}
          Enviar convites
        </Button>
        <StepLinks
          back={gettingStartedPath('organization')}
          skip={gettingStartedPath('task')}
        />
      </FieldGroup>
    </form>
  );
}
