import { ConflictError, NotFoundError } from '../http/domain-error.js';

export class EmailAlreadyRegisteredError extends ConflictError {
  constructor(options?: ErrorOptions) {
    super('email_already_registered', 'Email already registered.', options);
  }
}

export class UserNotFoundError extends NotFoundError {
  constructor() {
    super('user_not_found', 'User not found.');
  }
}
