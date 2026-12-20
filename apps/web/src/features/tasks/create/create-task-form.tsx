'use client';

import Link from 'next/link';
import { useActionState } from 'react';
import { FormActions } from '@/components/form/form-actions';
import { FormAlert } from '@/components/form/form-alert';
import { FormField } from '@/components/form/form-field';
import { FormTextarea } from '@/components/form/form-textarea';
import { AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import { useFieldChecks } from '@/lib/form/use-field-checks';
import { type AssigneeOption, AssigneeSelect } from '../form/assignee-select';
import { DueField } from '../form/due-field';
import { StatusSelect } from '../form/status-select';
import {
  TASK_FIELDS,
  TASK_LABELS,
  TASK_LIMITS,
  TASK_MESSAGES,
  TASK_OPTIONAL_FIELDS,
  type TaskField,
  toDueAt,
} from '../task-fields';
import { createTaskAction } from './actions';
import { initialCreateState } from './create-form-state';

/**
 * The form that creates a task in the active organization, with one of
 * `members` as its assignee, or none. The success goes to the page of the
 * task: no alert of it here.
 */
export function CreateTaskForm({
  members,
}: {
  members: readonly AssigneeOption[];
}) {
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
  // The fields of `form/` check nothing in the browser: the API does.
  const frameOf = (field: TaskField) => {
    const { id, name, error } = fieldProps(field);
    return { id, name, error };
  };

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
        <div className="grid gap-4 sm:grid-cols-2">
          <StatusSelect
            {...frameOf('status')}
            defaultValue={state.values.status}
          />
          <AssigneeSelect
            {...frameOf('assigneeId')}
            members={members}
            defaultValue={state.values.assigneeId || null}
          />
        </div>
        <DueField
          id={frameOf('dueAt').id}
          error={frameOf('dueAt').error}
          dateName="dueDate"
          timeName="dueTime"
          defaultValue={
            toDueAt(state.values.dueDate, state.values.dueTime) ?? null
          }
        />

        <FormActions>
          <Button type="submit" disabled={pending}>
            {pending && <Spinner />}
            Criar tarefa
          </Button>
        </FormActions>
      </FieldGroup>
    </form>
  );
}
