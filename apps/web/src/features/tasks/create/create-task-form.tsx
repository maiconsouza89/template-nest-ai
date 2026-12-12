'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { FormAlert } from '@/components/form/form-alert';
import { FormField } from '@/components/form/form-field';
import { FormSelect } from '@/components/form/form-select';
import { FormTextarea } from '@/components/form/form-textarea';
import { AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import { useFieldChecks } from '@/lib/form/use-field-checks';
import { statusLabel, TASK_STATUSES } from '../task';
import {
  TASK_FIELDS,
  TASK_LABELS,
  TASK_LIMITS,
  TASK_MESSAGES,
  TASK_OPTIONAL_FIELDS,
} from '../task-fields';
import { createTaskAction } from './actions';
import { initialCreateState } from './create-form-state';

const STATUS_OPTIONS = TASK_STATUSES.map((status) => ({
  value: status,
  label: statusLabel(status),
}));

/**
 * The form that creates a task in the active organization. The success
 * goes to the page of the task: no alert of it here.
 */
export function CreateTaskForm() {
  const [state, formAction, pending] = useActionState(
    createTaskAction,
    initialCreateState,
  );
  const { alertRef, alertLinks, handleSubmit, fieldProps } = useFieldChecks({
    state,
    fields: TASK_FIELDS,
    labels: TASK_LABELS,
    messages: TASK_MESSAGES,
    optional: TASK_OPTIONAL_FIELDS,
  });

  return (
    <form action={formAction} onSubmit={handleSubmit} noValidate>
      <FieldGroup>
        <FormAlert
          ref={alertRef}
          fieldsTitle="Corrija os campos para criar a tarefa"
          links={alertLinks}
        >
          {state.formError && (
            <>
              <AlertTitle>Não foi possível criar a tarefa</AlertTitle>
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
          {...fieldProps('title')}
          {...TASK_LIMITS.title}
          defaultValue={state.values.title}
        />
        <FormTextarea
          {...fieldProps('description')}
          {...TASK_LIMITS.description}
          defaultValue={state.values.description}
        />
        <FormSelect
          {...fieldProps('status')}
          options={STATUS_OPTIONS}
          defaultValue={state.values.status}
        />
        <FormField
          {...fieldProps('dueAt')}
          type="datetime-local"
          defaultValue={state.values.dueAt}
        />

        <Button type="submit" className="self-start" disabled={pending}>
          {pending && <Spinner />}
          Criar tarefa
        </Button>
      </FieldGroup>
    </form>
  );
}
