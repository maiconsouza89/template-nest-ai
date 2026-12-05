import { Policy } from '@nestjs/authorization';
import type { UserAccount } from './users.service.js';

/** Who may do what with user accounts. */
@Policy()
export class UsersPolicy {
  /** Listing every account is for administrators. */
  list(user: UserAccount | null): boolean {
    return user?.role === 'admin';
  }
}
