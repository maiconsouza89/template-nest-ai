import { Injectable } from '@nestjs/common';
import { mapPage, type Page, type PageParams } from '../database/page.js';
import { UserNotFoundError } from './users.errors.js';
import { type NewUser, UsersRepository } from './users.repository.js';
import type { User } from './users.table.js';

/** The row without the password hash; also what `@CurrentUser()` gives a handler. */
export type UserAccount = Omit<User, 'passwordHash'>;

/** What checking or resetting a password needs, and nothing else gets. */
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
  constructor(private readonly users: UsersRepository) {}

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

  async list(page: PageParams): Promise<Page<UserAccount>> {
    return mapPage(await this.users.findPage(page), toUserAccount);
  }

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

  setPasswordHash(id: string, passwordHash: string): Promise<void> {
    return this.users.setPasswordHash(id, passwordHash);
  }

  /** Writes only while the hash is still `current`; resolves `false` otherwise. */
  replacePasswordHash(
    id: string,
    current: string,
    replacement: string,
  ): Promise<boolean> {
    return this.users.replacePasswordHash(id, current, replacement);
  }

  /** Resolves `false` when `email` is no longer the address of the user. */
  markEmailVerified(id: string, email: string): Promise<boolean> {
    return this.users.setEmailVerified(id, normalizeEmail(email));
  }

  async promoteToAdmin(email: string): Promise<UserAccount> {
    const user = await this.users.setRoleByEmail(
      normalizeEmail(email),
      'admin',
    );
    if (!user) throw new UserNotFoundError();
    return toUserAccount(user);
  }
}
