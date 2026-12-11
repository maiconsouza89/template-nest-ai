'use client';

import { CircleCheckIcon } from 'lucide-react';
import Link from 'next/link';
import { useActionState } from 'react';
import { FormAlert } from '@/components/form/form-alert';
import { FormField } from '@/components/form/form-field';
import { FormSelect } from '@/components/form/form-select';
import { FormTextarea } from '@/components/form/form-textarea';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import { useFieldChecks } from '@/lib/form/use-field-checks';
import { statusLabel, type Task, TASK_STATUSES } from '../task';
import {
  TASK_FIELDS,
  TASK_LABELS,
  TASK_LIMITS,
  TASK_MESSAGES,
  TASK_OPTIONAL_FIELDS,
} from '../task-fields';
import { updateTaskAction } from './actions';
import { initialEditState } from './edit-form-state';

const STATUS_OPTIONS = TASK_STATUSES.map((status) => ({
  value: status,
  label: statusLabel(status),
}));

/** The form that edits the task, with what it has in the fields. */
export function EditTaskForm({ task }: { task: Task }) {
  const [state, formAction, pending] = useActionState(
    updateTaskAction,
    initialEditState(task),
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
      <input type="hidden" name="taskId" value={task.id} />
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
          fieldsTitle="Corrija os campos para salvar a tarefa"
          links={alertLinks}
        >
          {state.formError && (
            <>
              <AlertTitle>Não foi possível salvar a tarefa</AlertTitle>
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
          Salvar tarefa
        </Button>
      </FieldGroup>
    </form>
  );
}
