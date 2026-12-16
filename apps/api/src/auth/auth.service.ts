import {
  AuthenticationError,
  AuthenticationStorage,
  EmailVerificationService,
  PasswordHasher,
  PasswordResetService,
  SessionService,
  SignInService,
} from '@nestjs/authentication';
import { Injectable, Logger } from '@nestjs/common';
import { OrganizationsService } from '../organizations/organizations.service.js';
import {
  type UserAccount,
  type UserCredentials,
  UsersService,
} from '../users/users.service.js';
import {
  InvalidEmailVerificationTokenError,
  InvalidPasswordError,
  InvalidPasswordResetTokenError,
} from './auth.errors.js';
import type { RegisterInput } from './auth.schemas.js';
import { PasswordChangedNotifier } from './password-changed.notifier.js';

/** The organization of a sign-up that names none. */
const DEFAULT_ORGANIZATION_NAME = 'Minha organização';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly users: UsersService,
    private readonly organizations: OrganizationsService,
    private readonly passwordHasher: PasswordHasher,
    private readonly signInService: SignInService,
    private readonly emailVerification: EmailVerificationService,
    private readonly storage: AuthenticationStorage,
    private readonly passwordReset: PasswordResetService,
    private readonly sessions: SessionService,
    private readonly passwordChangedNotifier: PasswordChangedNotifier,
  ) {}

  /**
   * Creates the account, in one transaction with what comes with it: an
   * organization it owns, "Minha organização" when it names none, or, with
   * `invitationToken`, the membership of the invitation, which proves the
   * email. Rejects with `EmailAlreadyRegisteredError` when the email is
   * taken, and, from an invitation, as `OrganizationsService.acceptInvitation`
   * does.
   */
  async register(input: RegisterInput): Promise<UserAccount> {
    // Hashed before the transaction opens: it holds a connection while open.
    const account = {
      name: input.name,
      email: input.email,
      passwordHash: await this.passwordHasher.hash(input.password),
    };
    if (input.invitationToken !== undefined) {
      // Verified already: no link to send.
      return this.organizations.createFromInvitation(
        account,
        input.invitationToken,
      );
    }
    const { owner: user } = await this.organizations.createWithOwner(
      account,
      input.organizationName ?? DEFAULT_ORGANIZATION_NAME,
    );
    // After the commit: a mail sent from inside the transaction would go out
    // even if it were rolled back.
    try {
      await this.emailVerification.send(user);
    } catch (error) {
      // The account exists: failing the sign-up now would answer a retry with
      // "email already registered". The user asks for another link instead.
      this.logger.error(
        { err: error, userId: user.id },
        'Could not send the verification email',
      );
    }
    return user;
  }

  /** Rejects with `InvalidEmailVerificationTokenError`; the token is spent. */
  async verifyEmail(token: string): Promise<void> {
    const verified = await this.emailVerification.verify(token);
    if (!verified) throw new InvalidEmailVerificationTokenError();
  }

  /** The links sent before stop working. Sends nothing to a verified address. */
  async resendEmailVerification(user: UserAccount): Promise<void> {
    if (user.emailVerified) return;
    await this.storage.emailTokens.deleteUserEmailTokens(
      user.id,
      'email-verification',
    );
    await this.emailVerification.send(user);
  }

  /**
   * Opens a session for the account, and sets its cookie on the response;
   * the session the request carried, if any, ends (session fixation).
   * Rejects with a 401 `invalid_credentials`, the same for a wrong email and
   * a wrong password: the answer does not tell which emails have an account.
   */
  async login(email: string, password: string): Promise<UserAccount> {
    const user = await this.users.findCredentialsByEmail(email);
    // Checked even with no user (against a dummy hash), and before deciding:
    // an unknown email then takes as long as a wrong password.
    const valid = await this.passwordHasher.verify(
      password,
      user?.passwordHash,
    );
    if (!user || !valid) {
      throw new AuthenticationError('Invalid email or password.', {
        code: 'invalid_credentials',
      });
    }
    // The credentials carry only what the check needs. Read before the
    // session opens: a failure then leaves no session behind.
    const account = await this.users.findById(user.id);
    if (!account) throw new Error(`User ${user.id} vanished at sign-in.`);
    await this.signInService.signIn(user.id, { method: 'password' });
    return account;
  }

  /** Ends the session of the request, and clears its cookie on the response. */
  async logout(): Promise<void> {
    await this.signInService.signOut();
  }

  /**
   * Sets a new password for the signed-in account, which proves it knows the
   * current one. The session of the request goes on under a new id, its
   * cookie set on the response, and every other session of the account
   * ends. Rejects with `InvalidPasswordError`, and changes nothing, for a
   * wrong `currentPassword`. The mail that tells it is sent after.
   */
  async changePassword(
    user: UserAccount,
    currentPassword: string,
    newPassword: string,
  ): Promise<void> {
    const credentials = await this.checkedCredentials(user.id, currentPassword);
    // Only over the hash just checked: a change that won meanwhile made
    // `currentPassword` an old one.
    const replaced = await this.users.replacePasswordHash(
      user.id,
      credentials.passwordHash,
      await this.passwordHasher.hash(newPassword),
    );
    if (!replaced) throw new InvalidPasswordError();
    // Told as soon as the password changed: whatever fails below, it did.
    this.passwordChangedNotifier.passwordChanged(user.id);
    // A privilege change: the session that made it gets a new id.
    const rotated = await this.signInService.rotateSession();
    await this.sessions.revokeAll(user.id, { except: rotated?.session.id });
    // The session ended meanwhile (revoked, or rotated by another request):
    // the password is changed all the same, and the answer is the 401 the
    // guard gives a session that is gone.
    if (!rotated) {
      throw new AuthenticationError(undefined, { code: 'missing_credentials' });
    }
  }

  /**
   * Rejects with `InvalidPasswordError` unless `password` is the one of the
   * account: what the account does next asks for it.
   */
  async confirmPassword(userId: string, password: string): Promise<void> {
    await this.checkedCredentials(userId, password);
  }

  /**
   * Returns before the account is looked up, so the answer and its timing
   * are the same for every address. A failure to send is logged, not thrown.
   */
  requestPasswordReset(email: string): void {
    this.passwordReset.request(email);
  }

  /**
   * Rejects with `InvalidPasswordResetTokenError`; the token is spent. Also
   * ends every session of the user and marks the address verified.
   */
  async resetPassword(token: string, password: string): Promise<void> {
    const reset = await this.passwordReset.reset(token, password);
    if (!reset) throw new InvalidPasswordResetTokenError();
  }

  // The credentials of the account, once `password` proved to be its own.
  // Rejects with `InvalidPasswordError`.
  private async checkedCredentials(
    userId: string,
    password: string,
  ): Promise<UserCredentials> {
    const credentials = await this.users.findCredentialsById(userId);
    // Checked even with no credentials (against a dummy hash), as at sign-in.
    const valid = await this.passwordHasher.verify(
      password,
      credentials?.passwordHash,
    );
    if (!credentials || !valid) throw new InvalidPasswordError();
    return credentials;
  }
}
