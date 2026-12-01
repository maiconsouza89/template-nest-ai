import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { eq } from 'drizzle-orm';
import type { Database } from '../database/database.js';
import { isUniqueViolation } from '../database/unique-violation.js';
import { EmailAlreadyRegisteredError } from './users.errors.js';
import {
  USERS_EMAIL_UNIQUE,
  users,
  type User,
  type UserRole,
} from './users.table.js';

export interface NewUser {
  email: string;
  passwordHash: string;
}

/** The queries of the users feature. Inject it with `USERS_REPOSITORY`. */
export interface UsersRepository {
  /** Rejects with `EmailAlreadyRegisteredError` when the email is taken. */
  create(user: NewUser): Promise<User>;
  findById(id: string): Promise<User | undefined>;
  /** `email` as stored: in lower case. */
  findByEmail(email: string): Promise<User | undefined>;
  setPasswordHash(id: string, passwordHash: string): Promise<void>;
  /** Resolves with the updated user, or `undefined` when no user has the email. */
  setRoleByEmail(email: string, role: UserRole): Promise<User | undefined>;
}

export const USERS_REPOSITORY = Symbol('USERS_REPOSITORY');

@Injectable()
export class DrizzleUsersRepository implements UsersRepository {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async create(user: NewUser): Promise<User> {
    try {
      // The named fields only: whatever else the object carries (a `role`
      // from a request body) must not reach a column.
      const [created] = await this.db
        .insert(users)
        .values({ email: user.email, passwordHash: user.passwordHash })
        .returning();
      return created;
    } catch (error) {
      if (isUniqueViolation(error, USERS_EMAIL_UNIQUE)) {
        throw new EmailAlreadyRegisteredError({ cause: error });
      }
      throw error;
    }
  }

  async findById(id: string): Promise<User | undefined> {
    const [user] = await this.db.select().from(users).where(eq(users.id, id));
    return user;
  }

  async findByEmail(email: string): Promise<User | undefined> {
    const [user] = await this.db
      .select()
      .from(users)
      .where(eq(users.email, email));
    return user;
  }

  async setPasswordHash(id: string, passwordHash: string): Promise<void> {
    await this.db.update(users).set({ passwordHash }).where(eq(users.id, id));
  }

  async setRoleByEmail(
    email: string,
    role: UserRole,
  ): Promise<User | undefined> {
    const [updated] = await this.db
      .update(users)
      .set({ role })
      .where(eq(users.email, email))
      .returning();
    return updated;
  }
}
