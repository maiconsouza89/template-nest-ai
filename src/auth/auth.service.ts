import {
  AuthenticationError,
  PasswordHasher,
  RefreshTokenError,
  type TokenPair,
  TokenService,
} from '@nestjs/authentication';
import { Injectable, Logger } from '@nestjs/common';
import { type UserAccount, UsersService } from '../users/users.service.js';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly users: UsersService,
    private readonly passwordHasher: PasswordHasher,
    private readonly tokens: TokenService,
  ) {}

  /** Rejects with `EmailAlreadyRegisteredError` when the email is taken. */
  async register(email: string, password: string): Promise<UserAccount> {
    return this.users.create({
      email,
      passwordHash: await this.passwordHasher.hash(password),
    });
  }

  /**
   * Rejects with an `AuthenticationError` (a 401, `invalid_credentials`) when
   * the email or the password is wrong: the same for both, so the answer does
   * not tell which emails have an account.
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

    // The hash was made with a lower cost than the current one: upgrade it
    // now, the only moment the password is at hand.
    if (this.passwordHasher.needsRehash(user.passwordHash)) {
      await this.users.setPasswordHash(
        user.id,
        await this.passwordHasher.hash(password),
      );
    }
    return this.tokens.issue(user.id, { method: 'password' });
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
}
