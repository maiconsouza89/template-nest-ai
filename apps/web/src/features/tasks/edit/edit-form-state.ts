import type { FormState } from '@/lib/form/form-state';
import type { Task } from '../task';
import { type TaskField, type TaskValues, toLocalInput } from '../task-fields';

/** What the Server Action of the form that edits a task gives back to it. */
export type EditFormState = FormState<TaskField, TaskValues> & {
  /** The text of the alert of success: the action stays on the page. */
  success?: string;
  /** The email of the account is not verified: the alert links to it. */
  unverified?: boolean;
};

export const SAVED = 'Tarefa salva';

/** What the fields of the form show of a task: the due date in Brasília. */
export const valuesOf = (task: Task): TaskValues => ({
  title: task.title,
  description: task.description ?? '',
  status: task.status,
  dueAt: task.dueAt ? toLocalInput(task.dueAt) : '',
});

/** The form before an answer: what the task has. */
export const initialEditState = (task: Task): EditFormState => ({
  values: valuesOf(task),
});
