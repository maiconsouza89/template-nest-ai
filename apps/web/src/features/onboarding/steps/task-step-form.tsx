'use client';

import { useActionState } from 'react';
import { FormAlert } from '@/components/form/form-alert';
import { FormField } from '@/components/form/form-field';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import { useFieldChecks } from '@/lib/form/use-field-checks';
import { gettingStartedPath } from '@/lib/navigation';
import { taskStepAction } from './actions';
import { STEP_ACTION_CLASS } from './step-class';
import {
  TASK_STEP_FIELDS,
  TASK_STEP_LABELS,
  TASK_STEP_LIMITS,
  TASK_STEP_MESSAGES,
  type TaskStepState,
} from './step-fields';
import { StepFormError } from './step-form-error';
import { StepLinks } from './step-links';

const INITIAL_STATE: TaskStepState = { values: { title: '' } };

/**
 * The step Primeira tarefa: the title, and Criar tarefa, which creates the
 * task in the active organization and opens its page. Voltar goes to the
 * step Convites; Pular por agora, to the tasks.
 */
export function TaskStepForm() {
  const [state, formAction, pending] = useActionState(
    taskStepAction,
    INITIAL_STATE,
  );
  const { alertRef, alertLinks, handleSubmit, fieldProps } = useFieldChecks({
    state,
    fields: TASK_STEP_FIELDS,
    labels: TASK_STEP_LABELS,
    messages: TASK_STEP_MESSAGES,
  });

  return (
    <form action={formAction} onSubmit={handleSubmit} noValidate>
      <FieldGroup>
        <FormAlert
          ref={alertRef}
          fieldsTitle="Corrija o campo para criar a tarefa"
          links={alertLinks}
        >
          {state.formError && (
            <StepFormError
              title="Não foi possível criar a tarefa"
              state={state}
            />
          )}
        </FormAlert>
        <FormField
          {...fieldProps('title')}
          {...TASK_STEP_LIMITS.title}
          defaultValue={state.values.title}
        />
        <Button type="submit" className={STEP_ACTION_CLASS} disabled={pending}>
          {pending && <Spinner />}
          Criar tarefa
        </Button>
        <StepLinks back={gettingStartedPath('invitations')} skip="/tasks" />
      </FieldGroup>
    </form>
  );
}
