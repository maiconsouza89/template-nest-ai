import { redirect } from 'next/navigation';
import type { SearchParams } from '@/lib/search-params';
import { readActiveOrganization } from '@/lib/session/active-organization';
import { getAuthenticatedApi } from '@/lib/session/current-user';
import { endSessionPath } from '@/lib/session/safe-next';
import { listAssignableMembers } from '../form/list-assignable-members.api';
import { type Task, taskPath } from '../task';
import { isEditing } from '../task-page';
import { EditTaskForm } from './edit-task-form';

/**
 * The form that edits the task, when the page asks for it (`?edit=1`),
 * with the members of the active organization to choose the assignee
 * from. Without them, the form still saves, with the assignee of now.
 */
export async function EditTask({
  task,
  searchParams,
}: {
  task: Task;
  searchParams: SearchParams;
}) {
  if (!isEditing(await searchParams)) return null;
  // The page checked both before: here, only the members are asked.
  const api = await getAuthenticatedApi();
  const active = await readActiveOrganization();
  if (!api || active.status !== 'active') {
    return <EditTaskForm task={task} members={[]} />;
  }
  const answer = await listAssignableMembers(api, active.organization.id);
  if (!answer.ok && answer.status === 401) {
    redirect(endSessionPath(taskPath(task.id)));
  }
  // Without the members, the form still saves, with the assignee of now.
  return <EditTaskForm task={task} members={answer.ok ? answer.members : []} />;
}
