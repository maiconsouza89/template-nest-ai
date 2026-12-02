import { Inject, Injectable } from '@nestjs/common';
import { mapPage, type Page, type PageParams } from '../database/page.js';
import { UserNotFoundError } from './users.errors.js';
import {
  USERS_REPOSITORY,
  type NewUser,
  type UsersRepository,
} from './users.repository.js';
import type { User } from './users.table.js';

/**
 * A user as the rest of the app sees it: the row without the password hash.
 * It is also the signed-in user that `@CurrentUser()` gives a handler.
 */
export type UserAccount = Omit<User, 'passwordHash'>;

/**
 * What checking or resetting a password needs, and nothing else gets: the
 * password hash, and the address as the account has it stored.
 */
export type UserCredentials = Pick<User, 'id' | 'email' | 'passwordHash'>;

/** Emails are stored and looked up in one form, so casing never makes two accounts. */
function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

// Named fields, so a secret column added to the table later stays inside the
// feature until it is listed here.
function toUserAccount(user: User): UserAccount {
  return {
    id: user.id,
    email: user.email,
    emailVerified: user.emailVerified,
    role: user.role,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

@Injectable()
export class UsersService {
  constructor(
    @Inject(USERS_REPOSITORY) private readonly users: UsersRepository,
  ) {}

  /** Rejects with `EmailAlreadyRegisteredError` when the email is taken. */
  async create(user: NewUser): Promise<UserAccount> {
    const created = await this.users.create({
      email: normalizeEmail(user.email),
      passwordHash: user.passwordHash,
    });
    return toUserAccount(created);
  }

  async findById(id: string): Promise<UserAccount | undefined> {
    const user = await this.users.findById(id);
    return user && toUserAccount(user);
  }

  /** A page of the accounts, oldest first. */
  async list(page: PageParams): Promise<Page<UserAccount>> {
    return mapPage(await this.users.findPage(page), toUserAccount);
  }

  /** The password hash of the account with the email, to check or reset a password. */
  async findCredentialsByEmail(
    email: string,
  ): Promise<UserCredentials | undefined> {
    const user = await this.users.findByEmail(normalizeEmail(email));
    return (
      user && {
        id: user.id,
        email: user.email,
        passwordHash: user.passwordHash,
      }
    );
  }

  /** Replaces the password hash of an existing user. */
  setPasswordHash(id: string, passwordHash: string): Promise<void> {
    return this.users.setPasswordHash(id, passwordHash);
  }

  /**
   * Replaces the password hash only while it is still `current`, the one read
   * with `findCredentialsByEmail`. Resolves `false` when the password changed
   * in between, or the user is gone: nothing is written then.
   */
  replacePasswordHash(
    id: string,
    current: string,
    replacement: string,
  ): Promise<boolean> {
    return this.users.replacePasswordHash(id, current, replacement);
  }

  /**
   * Marks the email of the user as verified, if `email` is still their
   * address. Resolves `false` when it is not, or the user is gone.
   */
  markEmailVerified(id: string, email: string): Promise<boolean> {
    return this.users.setEmailVerified(id, normalizeEmail(email));
  }

  /** Rejects with `UserNotFoundError` when no user has the email. */
  async promoteToAdmin(email: string): Promise<UserAccount> {
    const user = await this.users.setRoleByEmail(
      normalizeEmail(email),
      'admin',
    );
    if (!user) throw new UserNotFoundError();
    return toUserAccount(user);
  }
}
