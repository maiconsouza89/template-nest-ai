import type { Task } from '../task';
import { type TaskValues, toLocalInput } from '../task-fields';
import type { TaskRefusedState } from '../task-problems';

/** What the Server Action of the form that edits a task gives back to it. */
export type EditFormState = TaskRefusedState & {
  /** The text of the alert of success: the action stays on the page. */
  success?: string;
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
