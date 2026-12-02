import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, eq, gt } from 'drizzle-orm';
import type { Database } from '../database/database.js';
import { type Page, type PageParams, toPage } from '../database/page.js';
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
  /**
   * A page of users in id order, which follows the order they were created
   * in. Not a snapshot: a user whose insert commits after the walk has passed
   * its id is left for the next walk.
   */
  findPage(page: PageParams): Promise<Page<User>>;
  setPasswordHash(id: string, passwordHash: string): Promise<void>;
  /**
   * Replaces the password hash only while it is still `current`. Resolves
   * `false` when it changed since it was read, or no user has the id.
   */
  replacePasswordHash(
    id: string,
    current: string,
    replacement: string,
  ): Promise<boolean>;
  /**
   * Marks the user verified only while `email` is their address. Resolves
   * `false` when no such user has it.
   */
  setEmailVerified(id: string, email: string): Promise<boolean>;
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

  async findPage({ limit, cursor }: PageParams): Promise<Page<User>> {
    // Keyset paging on the primary key: no OFFSET, and one row more than the
    // page to learn whether there is a next one.
    const rows = await this.db
      .select()
      .from(users)
      .where(cursor ? gt(users.id, cursor) : undefined)
      .orderBy(asc(users.id))
      .limit(limit + 1);
    return toPage(rows, limit);
  }

  async setPasswordHash(id: string, passwordHash: string): Promise<void> {
    await this.db.update(users).set({ passwordHash }).where(eq(users.id, id));
  }

  async replacePasswordHash(
    id: string,
    current: string,
    replacement: string,
  ): Promise<boolean> {
    // One conditional write: a password set between the read and this write
    // stays, instead of being overwritten by a hash of the one it replaced.
    const updated = await this.db
      .update(users)
      .set({ passwordHash: replacement })
      .where(and(eq(users.id, id), eq(users.passwordHash, current)))
      .returning({ id: users.id });
    return updated.length === 1;
  }

  async setEmailVerified(id: string, email: string): Promise<boolean> {
    // One conditional write: a link mailed to an address the user has since
    // changed verifies nothing.
    const updated = await this.db
      .update(users)
      .set({ emailVerified: true })
      .where(and(eq(users.id, id), eq(users.email, email)))
      .returning({ id: users.id });
    return updated.length === 1;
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
