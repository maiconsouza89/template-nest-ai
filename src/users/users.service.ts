import { Inject, Injectable } from '@nestjs/common';
import { UserNotFoundError } from './users.errors.js';
import {
  USERS_REPOSITORY,
  type NewUser,
  type UsersRepository,
} from './users.repository.js';
import type { User } from './users.table.js';

/** Emails are stored and looked up in one form, so casing never makes two accounts. */
function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

@Injectable()
export class UsersService {
  constructor(
    @Inject(USERS_REPOSITORY) private readonly users: UsersRepository,
  ) {}

  /** Rejects with `EmailAlreadyRegisteredError` when the email is taken. */
  create(user: NewUser): Promise<User> {
    return this.users.create({
      email: normalizeEmail(user.email),
      passwordHash: user.passwordHash,
    });
  }

  /** Rejects with `UserNotFoundError` when no user has the email. */
  async promoteToAdmin(email: string): Promise<User> {
    const user = await this.users.setRoleByEmail(
      normalizeEmail(email),
      'admin',
    );
    if (!user) throw new UserNotFoundError();
    return user;
  }
}
