'use server';

import { redirect } from 'next/navigation';
import { problemCode } from '@/lib/api/problems';
import { textOf } from '@/lib/form/form-data';
import {
  TASK_GONE_PATH,
  taskActionRefusedPath,
  taskDeletedPath,
} from '@/lib/navigation';
import { readActiveOrganization } from '@/lib/session/active-organization';
import {
  endRefusedSession,
  getAuthenticatedApi,
} from '@/lib/session/current-user';
import { loginPath } from '@/lib/session/safe-next';
import { taskPath } from '../task';
import { deleteTask } from './delete-task.api';

/**
 * Deletes the task of the confirmation, of the active organization, and
 * goes to the list with the notice; to the list, telling it is gone, when
 * it no longer exists; or back to the page of the task with why the API
 * refused it. The title is only for the notice.
 */
export async function deleteTaskAction(formData: FormData): Promise<void> {
  const taskId = textOf(formData, 'taskId');
  const title = textOf(formData, 'title');
  const page = taskPath(taskId);

  const api = await getAuthenticatedApi();
  if (!api) redirect(loginPath(page));
  // The organization is the active one, never one of the form.
  const active = await readActiveOrganization();
  if (active.status === 'signed-out') await endRefusedSession(page);
  // No organization to delete in: the list shows why.
  if (active.status !== 'active') redirect('/tasks');

  const answer = await deleteTask(api, active.organization.id, taskId);
  if (answer.status === 401) await endRefusedSession(page);
  if (answer.ok) redirect(taskDeletedPath(title));
  const code = problemCode(answer.problem);
  // Its page would only be "not found" now.
  if (code === 'task_not_found') redirect(TASK_GONE_PATH);
  // No longer a member of the active one: the list shows what is now.
  if (code === 'organization_not_found') redirect('/tasks');
  redirect(taskActionRefusedPath(taskId, code));
}
