import { Policy } from '@nestjs/authorization';
import type { UserAccount } from '../users/users.service.js';
import type { Member } from './organizations.repository.js';

/**
 * Who may do what in an organization. Every ability takes `membership`, the
 * caller's own, which the service loads first: someone who is not a member
 * never gets here, but a 404. The role of the system (`user.role`) counts for
 * nothing, so there is no `before()` letting an administrator through.
 */
@Policy()
export class OrganizationsPolicy {
  rename(_user: UserAccount, membership: Member): boolean {
    return membership.role === 'owner' || membership.role === 'admin';
  }

  /** Any role, to any member, the caller included. */
  changeMemberRole(_user: UserAccount, membership: Member): boolean {
    return membership.role === 'owner';
  }

  /** An owner removes anyone; an admin, members only. */
  removeMember(
    _user: UserAccount,
    membership: Member,
    member: Member,
  ): boolean {
    if (membership.role === 'owner') return true;
    return membership.role === 'admin' && member.role === 'member';
  }
}
