import {
  type Problem,
  problemCode,
  problemFieldErrors,
  problemMessage,
} from '@/lib/api/problems';
import { type FormState, refusedMessages } from '@/lib/form/form-state';
import {
  TASK_FIELDS,
  TASK_MESSAGES,
  type TaskField,
  type TaskValues,
  TITLE_TAKEN,
} from './task-fields';

// What the codes of the problems of the API mean in the actions of a task,
// for `problemMessage()`. The codes every form shares are in
// `@/lib/api/problems`.
export const TASK_PROBLEMS = {
  // Under the field of the title, in a form.
  task_title_taken: TITLE_TAKEN,
  task_not_found: 'A tarefa não existe mais.',
  email_unverified: 'Confirme seu email para mudar as tarefas.',
};

/** What the Server Action of a form of a task gives back of a refusal. */
export type TaskRefusedState = FormState<TaskField, TaskValues> & {
  /** The email of the account is not verified: the alert links to it. */
  unverified?: boolean;
};

/**
 * What the form of a task shows of a refusal of the API: the title taken
 * under its field, the errors of the fields of a `validation_error`, or
 * else the error of the form, with the link to the account when its email
 * is not verified. The fields keep `values`.
 */
export function refusedState(
  problem: Problem | undefined,
  values: TaskValues,
): TaskRefusedState {
  const code = problemCode(problem);
  if (code === 'task_title_taken') {
    return { values, fieldErrors: { title: TITLE_TAKEN } };
  }
  const fieldErrors = problemFieldErrors(
    problem,
    refusedMessages(TASK_MESSAGES),
    TASK_FIELDS,
  );
  if (fieldErrors) return { values, fieldErrors };
  const formError = problemMessage(problem, TASK_PROBLEMS);
  return code === 'email_unverified'
    ? { values, formError, unverified: true }
    : { values, formError };
}
