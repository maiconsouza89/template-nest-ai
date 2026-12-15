'use server';

import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { problemMessage } from '@/lib/api/problems';
import { textOf } from '@/lib/form/form-data';
import { taskCreatedPath } from '@/lib/navigation';
import { readActiveOrganization } from '@/lib/session/active-organization';
import {
  endRefusedSession,
  getAuthenticatedApi,
} from '@/lib/session/current-user';
import { loginPath } from '@/lib/session/safe-next';
import type { TaskStatus } from '../task';
import { TASK_MESSAGES, type TaskFormValues, toDueAt } from '../task-fields';
import { refusedState } from '../task-problems';
import type { CreateFormState } from './create-form-state';
import { createTask } from './create-task.api';

const PAGE = '/tasks/new';

/**
 * Creates the task of the form in the active organization and goes to its
 * page, telling it was created.
 */
export async function createTaskAction(
  _previous: CreateFormState,
  formData: FormData,
): Promise<CreateFormState> {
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

  const api = await getAuthenticatedApi();
  if (!api) redirect(loginPath(PAGE));
  // The organization is the active one, never one of the form.
  const active = await readActiveOrganization();
  if (active.status === 'signed-out') await endRefusedSession(PAGE);
  if (active.status !== 'active') {
    // No organization to create in: the page shows why.
    refresh();
    return { values, formError: problemMessage(undefined) };
  }

  const answer = await createTask(api, active.organization.id, {
    title: values.title,
    // Whatever the form sent: the API refuses what is not a status.
    status: values.status as TaskStatus,
    // An empty one stays out: the task has none.
    ...(values.description !== '' && { description: values.description }),
    // Empty for no assignee: the task is created with none.
    ...(values.assigneeId !== '' && { assigneeId: values.assigneeId }),
    ...(dueAt && { dueAt }),
  });
  // The call itself is the real check of the session.
  if (answer.status === 401) await endRefusedSession(PAGE);
  if (!answer.ok) return refusedState(answer.problem, values);
  redirect(taskCreatedPath(answer.data.id, answer.data.title));
}
