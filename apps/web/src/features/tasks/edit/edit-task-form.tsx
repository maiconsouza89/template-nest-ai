'use client';

import type { Route } from 'next';
import Link from 'next/link';
import { useActionState } from 'react';
import { FormActions } from '@/components/form/form-actions';
import { FormAlert } from '@/components/form/form-alert';
import { FormField } from '@/components/form/form-field';
import { FormTextarea } from '@/components/form/form-textarea';
import { AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button, buttonVariants } from '@/components/ui/button';
import { FieldGroup } from '@/components/ui/field';
import { Spinner } from '@/components/ui/spinner';
import { useFieldChecks } from '@/lib/form/use-field-checks';
import { type AssigneeOption, AssigneeSelect } from '../form/assignee-select';
import { DueField } from '../form/due-field';
import { StatusSelect } from '../form/status-select';
import { type Task, taskPath } from '../task';
import {
  TASK_FIELDS,
  TASK_LABELS,
  TASK_LIMITS,
  TASK_MESSAGES,
  TASK_OPTIONAL_FIELDS,
  type TaskField,
  toDueAt,
} from '../task-fields';
import { updateTaskAction } from './actions';
import { initialEditState } from './edit-form-state';

/**
 * The members to offer as the assignee: `members`, and the assignee of
 * now when they do not have it (a list refused, or past its 100 first),
 * for a save not to take it out unasked.
 */
function optionsOf(
  task: Task,
  members: readonly AssigneeOption[],
): readonly AssigneeOption[] {
  const { assignee } = task;
  if (!assignee || members.some(({ id }) => id === assignee.id)) {
    return members;
  }
  return [...members, assignee].sort((a, b) => a.email.localeCompare(b.email));
}

/**
 * The form that edits the task, with what it has in the fields and one of
 * `members` as its assignee, or none. The success goes to the task to
 * read; "Cancelar" goes there with no change.
 */
export function EditTaskForm({
  task,
  members,
}: {
  task: Task;
  members: readonly AssigneeOption[];
}) {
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
  // The fields of `form/` check nothing in the browser: the API does.
  const frameOf = (field: TaskField) => {
    const { id, name, error } = fieldProps(field);
    return { id, name, error };
  };
  const due = frameOf('dueAt');

  return (
    <form action={formAction} onSubmit={handleSubmit} noValidate>
      <input type="hidden" name="taskId" value={task.id} />
      <FieldGroup>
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
        <div className="grid gap-4 sm:grid-cols-2">
          <StatusSelect
            {...frameOf('status')}
            defaultValue={state.values.status}
          />
          <AssigneeSelect
            {...frameOf('assigneeId')}
            members={optionsOf(task, members)}
            defaultValue={state.values.assigneeId || null}
          />
        </div>
        <DueField
          id={due.id}
          error={due.error}
          dateName="dueDate"
          timeName="dueTime"
          defaultValue={
            toDueAt(state.values.dueDate, state.values.dueTime) ?? null
          }
        />

        <FormActions>
          <Button
            type="submit"
            size="lg"
            className="min-w-40"
            disabled={pending}
          >
            {pending && <Spinner />}
            Salvar
          </Button>
          <Link
            href={taskPath(task.id) as Route}
            className={buttonVariants({ variant: 'outline', size: 'lg' })}
          >
            Cancelar
          </Link>
        </FormActions>
      </FieldGroup>
    </form>
  );
}
