import { TITLE_TAKEN } from './task-fields';

// What the codes of the problems of the API mean in the actions of a task,
// for `problemMessage()`. The codes every form shares are in
// `@/lib/api/problems`.
export const TASK_PROBLEMS = {
  // Under the field of the title, in a form.
  task_title_taken: TITLE_TAKEN,
  task_not_found: 'A tarefa não existe mais.',
  email_unverified: 'Confirme seu email para mudar as tarefas.',
};
