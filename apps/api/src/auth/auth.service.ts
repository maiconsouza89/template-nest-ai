import {
  AuthenticationError,
  AuthenticationStorage,
  EmailVerificationService,
  PasswordHasher,
  PasswordResetService,
  RefreshTokenError,
  type TokenPair,
  TokenService,
} from '@nestjs/authentication';
import { Injectable, Logger } from '@nestjs/common';
import { OrganizationsService } from '../organizations/organizations.service.js';
import { type UserAccount, UsersService } from '../users/users.service.js';
import {
  InvalidEmailVerificationTokenError,
  InvalidPasswordResetTokenError,
} from './auth.errors.js';
import type { RegisterInput } from './auth.schemas.js';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly users: UsersService,
    private readonly organizations: OrganizationsService,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokens: TokenService,
    private readonly emailVerification: EmailVerificationService,
    private readonly storage: AuthenticationStorage,
    private readonly passwordReset: PasswordResetService,
  ) {}

  /**
   * Creates the account, in one transaction with what comes with it: an
   * organization it owns, or, with `invitationToken`, the membership of the
   * invitation, which proves the email. Rejects with
   * `EmailAlreadyRegisteredError` when the email is taken, and, from an
   * invitation, as `OrganizationsService.acceptInvitation` does.
   */
  async register(input: RegisterInput): Promise<UserAccount> {
    // Hashed before the transaction opens: it holds a connection while open.
    const account = {
      email: input.email,
      passwordHash: await this.passwordHasher.hash(input.password),
    };
    if ('invitationToken' in input) {
      // Verified already: no link to send.
      return this.organizations.createFromInvitation(
        account,
        input.invitationToken,
      );
    }
    const { owner: user } = await this.organizations.createWithOwner(
      account,
      input.organizationName,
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
   * Rejects with a 401 `invalid_credentials`, the same for a wrong email and
   * a wrong password: the answer does not tell which emails have an account.
   */
  async login(email: string, password: string): Promise<TokenPair> {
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
    return this.tokens.issue(user.id, { method: 'password' });
  }

  /**
   * Rejects with a 401 `invalid_refresh_token`, whatever is wrong with the
   * token. A spent token that comes back revokes its whole family.
   */
  async refresh(refreshToken: string): Promise<TokenPair> {
    try {
      return await this.tokens.refresh(refreshToken);
    } catch (error) {
      if (error instanceof RefreshTokenError) {
        // Two parties hold the token: the sign of a stolen one.
        if (error.reason === 'reused') {
          this.logger.warn(
            'A spent refresh token was presented again: its family was revoked',
          );
        }
        throw new AuthenticationError('Invalid refresh token.', {
          code: 'invalid_refresh_token',
          cause: error,
        });
      }
      throw error;
    }
  }

  /**
   * Revokes the family of the token; an unknown token is not an error.
   * Access tokens already issued last until they expire.
   */
  async logout(refreshToken: string): Promise<void> {
    await this.tokens.revoke(refreshToken);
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
   * revokes the user's refresh tokens and marks the address verified.
   */
  async resetPassword(token: string, password: string): Promise<void> {
    const reset = await this.passwordReset.reset(token, password);
    if (!reset) throw new InvalidPasswordResetTokenError();
  }
}
