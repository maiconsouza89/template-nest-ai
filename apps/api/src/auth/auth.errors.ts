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
