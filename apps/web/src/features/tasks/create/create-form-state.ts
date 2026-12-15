import type { TaskFormValues } from '../task-fields';
import type { TaskRefusedState } from '../task-problems';

/**
 * What the Server Action of the form that creates a task gives back to it:
 * only a refusal, since a success goes to the page of the task.
 */
export type CreateFormState = TaskRefusedState<TaskFormValues>;

/** The form before an answer: the fields empty, the task to do. */
export const initialCreateState: CreateFormState = {
  values: {
    title: '',
    description: '',
    status: 'todo',
    assigneeId: '',
    dueDate: '',
    dueTime: '',
  },
};
