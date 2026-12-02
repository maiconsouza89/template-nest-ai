import { Policy } from '@nestjs/authorization';
import type { UserAccount } from '../users/users.service.js';

/**
 * Who may do what with tasks. There is no `before()` that lets an admin
 * through, and no ability over a task: which tasks a user reaches is decided
 * by the queries, all scoped by owner, so the task of another user is a 404
 * for an admin too.
 */
@Policy()
export class TasksPolicy {
  /** Every signed-in account manages tasks, whatever its role: its own. */
  manage(user: UserAccount | null): boolean {
    return user !== null;
  }
}
