import {
  ConflictException,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';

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

/** The assignee is an account that is not a member of the organization, or none. */
export class AssigneeNotMemberError extends UnprocessableEntityException {
  constructor(cause?: unknown) {
    super('The assignee is not a member of the organization.', {
      errorCode: 'assignee_not_member',
      cause,
    });
  }
}
