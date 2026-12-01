import type { UserAccount } from './users.service.js';
import type { UserRole } from './users.table.js';

export interface UserResponse {
  id: string;
  email: string;
  emailVerified: boolean;
  role: UserRole;
  createdAt: Date;
  updatedAt: Date;
}

/**
 * A user as the API shows it. Named fields, so a field added to the account
 * stays out of the responses until it is listed here.
 */
export function toUserResponse(user: UserAccount): UserResponse {
  return {
    id: user.id,
    email: user.email,
    emailVerified: user.emailVerified,
    role: user.role,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}
