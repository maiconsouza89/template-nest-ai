import {
  type Problem,
  problemCode,
  problemFieldErrors,
  problemMessage,
} from '@/lib/api/problems';
import { type FormState, refusedMessages } from '@/lib/form/form-state';
import {
  TASK_FIELDS,
  NOT_A_MEMBER,
  TASK_MESSAGES,
  type TaskField,
  type TaskFormValues,
  TITLE_TAKEN,
} from './task-fields';

// What the codes of the problems of the API mean in the actions of a task,
// for `problemMessage()`. The codes every form shares are in
// `@/lib/api/problems`.
export const TASK_PROBLEMS = {
  // Under the field of the title, in a form.
  task_title_taken: TITLE_TAKEN,
  // Under the field of the assignee, in a form.
  assignee_not_member: NOT_A_MEMBER,
  task_not_found: 'A tarefa não existe mais.',
  email_unverified: 'Confirme seu email para mudar as tarefas.',
};

/**
 * What the Server Action of a form of a task gives back of a refusal, with
 * what the form sent in `values`.
 */
export type TaskRefusedState<Values = TaskFormValues> = FormState<
  TaskField,
  Values
> & {
  /** The email of the account is not verified: the alert links to it. */
  unverified?: boolean;
};

// The problems a form shows under a field: the field of each.
const FIELD_PROBLEMS = {
  task_title_taken: 'title',
  assignee_not_member: 'assigneeId',
} as const satisfies Partial<Record<keyof typeof TASK_PROBLEMS, TaskField>>;

// Own keys only: a code such as `constructor` is not a field problem.
const isFieldProblem = (code: string): code is keyof typeof FIELD_PROBLEMS =>
  Object.hasOwn(FIELD_PROBLEMS, code);

/**
 * What the form of a task shows of a refusal of the API: the title taken
 * and the assignee that is not a member under their fields, the errors of
 * the fields of a `validation_error`, or else the error of the form, with
 * the link to the account when its email is not verified. The fields keep
 * `values`.
 */
export function refusedState<Values>(
  problem: Problem | undefined,
  values: Values,
): TaskRefusedState<Values> {
  const code = problemCode(problem);
  if (code && isFieldProblem(code)) {
    return {
      values,
      fieldErrors: { [FIELD_PROBLEMS[code]]: TASK_PROBLEMS[code] },
    };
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
