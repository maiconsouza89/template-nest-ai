import { AuthenticationError, SignInService } from '@nestjs/authentication';
import { Injectable, Logger } from '@nestjs/common';
import { Transactional } from '@nestjs-cls/transactional';
import { AuthService } from '../auth/auth.service.js';
import {
  type AccountDeletionPreview,
  OrganizationsService,
} from '../organizations/organizations.service.js';
import { type UserAccount, UsersService } from '../users/users.service.js';
import { AccountDeletedMailer } from './account-deleted.mailer.js';

/** The deletion of the signed-in account, and what it would do. */
@Injectable()
export class AccountService {
  private readonly logger = new Logger(AccountService.name);

  constructor(
    private readonly auth: AuthService,
    private readonly organizations: OrganizationsService,
    private readonly users: UsersService,
    private readonly signInService: SignInService,
    private readonly mailer: AccountDeletedMailer,
  ) {}

  /** The organizations that block the deletion, and the ones that go with it. */
  deletionPreview(user: UserAccount): Promise<AccountDeletionPreview> {
    return this.organizations.deletionPreview(user);
  }

  /**
   * Deletes the account for good, once `password` proves it: the
   * organizations it is the only member of go with it, it leaves the others,
   * and every session of it ends, its cookie cleared on the response. Rejects
   * with `InvalidPasswordError` or `SoleOwnerError`, and changes nothing. The
   * mail that tells it is sent after: a failure is logged, and the deletion
   * holds.
   */
  async delete(user: UserAccount, password: string): Promise<void> {
    // Before the transaction opens: the hash is slow, and it holds a
    // connection while open.
    await this.auth.confirmPassword(user.id, password);
    const deletedOrganizations = await this.writeDeletion(user);
    try {
      await this.mailer.send({ to: user.email, deletedOrganizations });
    } catch (error) {
      // No email in the log: the account is gone.
      this.logger.error(
        { err: error, userId: user.id },
        'Could not mail that the account was deleted',
      );
    }
  }

  // The part of `delete` that writes, in a transaction that ends before the
  // email is sent. Resolves the names of the organizations deleted.
  @Transactional()
  private async writeDeletion(user: UserAccount): Promise<string[]> {
    const deletedOrganizations =
      await this.organizations.leaveAllForDeletion(user);
    // Deleted by another request meanwhile: the answer is the 401 the guard
    // gives an account that is gone, and no second mail.
    if (!(await this.users.delete(user.id))) {
      throw new AuthenticationError(undefined, { code: 'missing_credentials' });
    }
    // The session store writes through the transaction: the sessions end
    // with the account, or stay with it.
    await this.signInService.signOutEverywhere(user.id);
    return deletedOrganizations;
  }
}
