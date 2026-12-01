import type { UserAccount } from '../users/users.service.js';

export interface RegisteredUserResponse {
  id: string;
  email: string;
  emailVerified: boolean;
  createdAt: Date;
}

/** The answer of a sign-up. */
export function toRegisteredUserResponse(
  user: UserAccount,
): RegisteredUserResponse {
  return {
    id: user.id,
    email: user.email,
    emailVerified: user.emailVerified,
    createdAt: user.createdAt,
  };
}

/** The answer of an email verification. */
export interface EmailVerifiedResponse {
  emailVerified: true;
}

/** The answer of a password reset. */
export interface PasswordResetResponse {
  passwordReset: true;
}
