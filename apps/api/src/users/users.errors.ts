import { ConflictException, NotFoundException } from '@nestjs/common';

export class EmailAlreadyRegisteredError extends ConflictException {
  constructor(cause?: unknown) {
    super('Email already registered.', {
      errorCode: 'email_already_registered',
      cause,
    });
  }
}

export class UserNotFoundError extends NotFoundException {
  constructor() {
    super('User not found.', { errorCode: 'user_not_found' });
  }
}
