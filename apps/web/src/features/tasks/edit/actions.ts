'use server';

import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { problemMessage } from '@/lib/api/problems';
import { textOf } from '@/lib/form/form-data';
import type { FieldErrors } from '@/lib/form/form-state';
import { taskSavedPath } from '@/lib/navigation';
import { readActiveOrganization } from '@/lib/session/active-organization';
import {
  endRefusedSession,
  getAuthenticatedApi,
} from '@/lib/session/current-user';
import { loginPath } from '@/lib/session/safe-next';
import { findTask } from '../find-task.api';
import { taskPath, type TaskStatus } from '../task';
import {
  TASK_MESSAGES,
  type TaskField,
  type TaskFormValues,
  toDueAt,
} from '../task-fields';
import { refusedState } from '../task-problems';
import type { EditFormState } from './edit-form-state';
import { updateTask } from './update-task.api';

/**
 * Saves the task of the form, of the active organization, and goes to the
 * task to read, telling it was saved. The API does not erase a description
 * or a due date: the form says so, with no change, when it empties one the
 * task has. The assignee is the one field that may be taken out.
 */
export async function updateTaskAction(
  _previous: EditFormState,
  formData: FormData,
): Promise<EditFormState> {
  const taskId = textOf(formData, 'taskId');
  const values: TaskFormValues = {
    title: textOf(formData, 'title'),
    // A form sends the line breaks of a `<textarea>` as `\r\n`: the limit
    // of the API, and of the field, counts each as one character.
    description: textOf(formData, 'description').replaceAll('\r\n', '\n'),
    status: textOf(formData, 'status'),
    assigneeId: textOf(formData, 'assigneeId'),
    dueDate: textOf(formData, 'dueDate'),
    dueTime: textOf(formData, 'dueTime'),
  };
  // Only what stops a call that cannot work: the rules are of the API.
  if (values.title.trim() === '') {
    return { values, fieldErrors: { title: TASK_MESSAGES.title.missing } };
  }
  // A time with no day is not a due date either.
  const dueAt = toDueAt(values.dueDate, values.dueTime);
  if ((values.dueDate !== '' || values.dueTime !== '') && !dueAt) {
    return { values, fieldErrors: { dueAt: TASK_MESSAGES.dueAt.invalid } };
  }

  const page = taskPath(taskId);
  const api = await getAuthenticatedApi();
  if (!api) redirect(loginPath(page));
  // The organization is the active one, never one of the form.
  const active = await readActiveOrganization();
  if (active.status === 'signed-out') await endRefusedSession(page);
  if (active.status !== 'active') {
    // No organization to save in: the page shows why.
    refresh();
    return { values, formError: problemMessage(undefined) };
  }
  const organizationId = active.organization.id;

  if (values.description === '' || !dueAt) {
    // What the task has now tells an empty field from an erased one.
    const answer = await findTask(api, organizationId, taskId);
    // The call itself is the real check of the session.
    if (answer.status === 401) await endRefusedSession(page);
    if (!answer.ok) return refusedState(answer.problem, values);
    const fieldErrors: FieldErrors<TaskField> = {};
    if (values.description === '' && answer.data.description) {
      fieldErrors.description = TASK_MESSAGES.description.missing;
    }
    if (!dueAt && answer.data.dueAt) {
      fieldErrors.dueAt = TASK_MESSAGES.dueAt.missing;
    }
    if (Object.keys(fieldErrors).length > 0) return { values, fieldErrors };
  }

  const answer = await updateTask(api, organizationId, taskId, {
    title: values.title,
    // Whatever the form sent: the API refuses what is not a status.
    status: values.status as TaskStatus,
    // Always sent: empty is "Sem responsável", which takes it out.
    assigneeId: values.assigneeId === '' ? null : values.assigneeId,
    // An empty one stays out: a `null` is a 400.
    ...(values.description !== '' && { description: values.description }),
    ...(dueAt && { dueAt }),
  });
  if (answer.status === 401) await endRefusedSession(page);
  if (!answer.ok) return refusedState(answer.problem, values);
  redirect(taskSavedPath(taskId));
}
