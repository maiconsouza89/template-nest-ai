import { ConflictError, NotFoundError } from '../http/domain-error.js';

/** Also what the task of another user is: its existence is not revealed. */
export class TaskNotFoundError extends NotFoundError {
  constructor() {
    super('task_not_found', 'Task not found.');
  }
}

export class TaskTitleTakenError extends ConflictError {
  constructor(options?: ErrorOptions) {
    super(
      'task_title_taken',
      'A task with this title already exists.',
      options,
    );
  }
}
