import type { Task } from '../task';
import { type TaskFormValues, toDueInputs } from '../task-fields';
import type { TaskRefusedState } from '../task-problems';

/**
 * What the Server Action of the form that edits a task gives back to it:
 * only a refusal, since a success goes to the task to read.
 */
export type EditFormState = TaskRefusedState;

/**
 * What the fields of the form show of a task: the due date as the day and
 * the time of Brasília, the time empty at 23:59; the assignee by the id of
 * the account, empty for none.
 */
export function valuesOf(task: Task): TaskFormValues {
  const due = task.dueAt ? toDueInputs(task.dueAt) : { date: '', time: '' };
  return {
    title: task.title,
    description: task.description ?? '',
    status: task.status,
    assigneeId: task.assignee?.id ?? '',
    dueDate: due.date,
    dueTime: due.time,
  };
}

/** The form before an answer: what the task has. */
export const initialEditState = (task: Task): EditFormState => ({
  values: valuesOf(task),
});
