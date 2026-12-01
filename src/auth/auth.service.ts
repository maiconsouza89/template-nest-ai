import {
  type AccessTokenResult,
  AuthenticationError,
  PasswordHasher,
  TokenService,
} from '@nestjs/authentication';
import { Injectable } from '@nestjs/common';
import { type UserAccount, UsersService } from '../users/users.service.js';

@Injectable()
export class AuthService {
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
  async login(email: string, password: string): Promise<AccessTokenResult> {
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
}
