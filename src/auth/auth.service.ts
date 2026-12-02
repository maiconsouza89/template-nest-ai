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
import {
  type UserAccount,
  type UserCredentials,
  UsersService,
} from '../users/users.service.js';
import {
  InvalidEmailVerificationTokenError,
  InvalidPasswordResetTokenError,
} from './auth.errors.js';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly users: UsersService,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokens: TokenService,
    private readonly emailVerification: EmailVerificationService,
    private readonly storage: AuthenticationStorage,
    private readonly passwordReset: PasswordResetService,
  ) {}

  /**
   * Creates the account and mails the link that verifies its address. Rejects
   * with `EmailAlreadyRegisteredError` when the email is taken.
   */
  async register(email: string, password: string): Promise<UserAccount> {
    const user = await this.users.create({
      email,
      passwordHash: await this.passwordHasher.hash(password),
    });
    try {
      await this.emailVerification.send(user);
    } catch (error) {
      // The account exists: failing the sign-up now would answer a retry with
      // "email already registered". The user asks for another link instead.
      this.logger.error('Could not send the verification email', error, {
        userId: user.id,
      });
    }
    return user;
  }

  /**
   * Marks the address the token was mailed to as verified; the token is
   * spent. Rejects with `InvalidEmailVerificationTokenError` when the token is
   * unknown, already used or expired, or the address is no longer the user's.
   */
  async verifyEmail(token: string): Promise<void> {
    const verified = await this.emailVerification.verify(token);
    if (!verified) throw new InvalidEmailVerificationTokenError();
  }

  /**
   * Mails a new verification link to the user, and the links sent before
   * stop working. Nothing is sent to an address already verified. Deleting
   * and sending are two steps: requests at the same time can leave more than
   * one link pending, as many as the rate limit of the route lets through.
   */
  async resendEmailVerification(user: UserAccount): Promise<void> {
    if (user.emailVerified) return;
    await this.storage.emailTokens.deleteUserEmailTokens(
      user.id,
      'email-verification',
    );
    await this.emailVerification.send(user);
  }

  /**
   * Rejects with an `AuthenticationError` (a 401, `invalid_credentials`) when
   * the email or the password is wrong: the same for both, so the answer does
   * not tell which emails have an account.
   */
  async login(email: string, password: string): Promise<TokenPair> {
    const user = await this.checkCredentials(email, password);

    // The hash was made with a lower cost than the current one: upgrade it
    // now, the only moment the password is at hand. Only over the hash that
    // was checked: a password reset that finished in the meantime keeps its
    // password. When the hash changed, the password is checked again against
    // the new one: it still matches after a concurrent login upgraded the
    // hash, and no longer does after a reset, which then refuses this login.
    if (this.passwordHasher.needsRehash(user.passwordHash)) {
      const replaced = await this.users.replacePasswordHash(
        user.id,
        user.passwordHash,
        await this.passwordHasher.hash(password),
      );
      if (!replaced) await this.checkCredentials(email, password);
    }
    return this.tokens.issue(user.id, { method: 'password' });
  }

  /** The credentials of the account, when the password is its password. */
  private async checkCredentials(
    email: string,
    password: string,
  ): Promise<UserCredentials> {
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
    return user;
  }

  /**
   * Exchanges a refresh token for a new pair; the token is spent. Rejects with
   * an `AuthenticationError` (a 401, `invalid_refresh_token`) when the token
   * is unknown, expired, revoked or already spent: the same for all, so the
   * answer tells a thief nothing. A spent token that comes back revokes its
   * whole family, successors included.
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
   * Signs out the sign-in the refresh token belongs to: revokes its family.
   * An unknown token is not an error, so the answer does not tell which
   * tokens exist. Access tokens already issued last until they expire.
   */
  async logout(refreshToken: string): Promise<void> {
    await this.tokens.revoke(refreshToken);
  }

  /**
   * Mails a password reset link to the address, if it has an account. Returns
   * at once, before the account is looked up: the answer and its timing are
   * the same for every address. A failure to send is logged, not thrown.
   */
  requestPasswordReset(email: string): void {
    this.passwordReset.request(email);
  }

  /**
   * Sets the password with a reset token; the token is spent. Every refresh
   * token of the user is revoked, so whoever knew the old password has to
   * sign in again, and the address is marked verified: the link reached it.
   * Rejects with `InvalidPasswordResetTokenError` when the token is unknown,
   * already used or expired, or the account changed its address or password
   * since the link was sent.
   */
  async resetPassword(token: string, password: string): Promise<void> {
    const reset = await this.passwordReset.reset(token, password);
    if (!reset) throw new InvalidPasswordResetTokenError();
  }
}
