import { BusinessRuleError } from '../http/domain-error.js';

/**
 * The same for a token that is unknown, already used, expired or sent to an
 * address the user has since changed: the answer does not tell them apart.
 */
export class InvalidEmailVerificationTokenError extends BusinessRuleError {
  constructor() {
    super(
      'invalid_email_verification_token',
      'The email verification token is invalid or has expired.',
    );
  }
}

/**
 * The same for a token that is unknown, already used or expired, and for one
 * whose account changed its address or password since the link was sent.
 */
export class InvalidPasswordResetTokenError extends BusinessRuleError {
  constructor() {
    super(
      'invalid_password_reset_token',
      'The password reset token is invalid or has expired.',
    );
  }
}
