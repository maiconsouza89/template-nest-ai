import { ConflictException, NotFoundException } from '@nestjs/common';

/** Also what the task of another organization is: its existence is not revealed. */
export class TaskNotFoundError extends NotFoundException {
  constructor() {
    super('Task not found.', { errorCode: 'task_not_found' });
  }
}

export class TaskTitleTakenError extends ConflictException {
  constructor(cause?: unknown) {
    super('A task with this title already exists.', {
      errorCode: 'task_title_taken',
      cause,
    });
  }
}
