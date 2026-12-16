import { UnprocessableEntityException } from '@nestjs/common';

// One answer for an unknown, used, expired or outdated token: it does not tell them apart.
export class InvalidEmailVerificationTokenError extends UnprocessableEntityException {
  constructor() {
    super('The email verification token is invalid or has expired.', {
      errorCode: 'invalid_email_verification_token',
    });
  }
}

export class InvalidPasswordResetTokenError extends UnprocessableEntityException {
  constructor() {
    super('The password reset token is invalid or has expired.', {
      errorCode: 'invalid_password_reset_token',
    });
  }
}

// The password the signed-in account typed to confirm what it does is not
// its own. A 422, not the 401 of the login: the session is still good.
export class InvalidPasswordError extends UnprocessableEntityException {
  constructor() {
    super('The password is incorrect.', { errorCode: 'invalid_password' });
  }
}
