import { Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import { and, asc, eq, gt } from 'drizzle-orm';
import type { DatabaseAdapter } from '../database/database.js';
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
  /** Without one, the account has no name (`null`). */
  name?: string;
  /** Proved already, as by an invitation. Not verified by default. */
  emailVerified?: boolean;
}

@Injectable()
export class UsersRepository {
  constructor(private readonly txHost: TransactionHost<DatabaseAdapter>) {}

  async create(user: NewUser): Promise<User> {
    try {
      // The named fields only: whatever else the object carries (a `role`
      // from a request body) must not reach a column.
      const [created] = await this.txHost.tx
        .insert(users)
        .values({
          email: user.email,
          passwordHash: user.passwordHash,
          name: user.name,
          emailVerified: user.emailVerified ?? false,
        })
        .returning();
      return created;
    } catch (error) {
      if (isUniqueViolation(error, USERS_EMAIL_UNIQUE)) {
        throw new EmailAlreadyRegisteredError(error);
      }
      throw error;
    }
  }

  async findById(id: string): Promise<User | undefined> {
    const [user] = await this.txHost.tx
      .select()
      .from(users)
      .where(eq(users.id, id));
    return user;
  }

  // `email` as stored: in lower case.
  async findByEmail(email: string): Promise<User | undefined> {
    const [user] = await this.txHost.tx
      .select()
      .from(users)
      .where(eq(users.email, email));
    return user;
  }

  async findPage({ limit, cursor }: PageParams): Promise<Page<User>> {
    // Keyset paging on the primary key: no OFFSET, and one row more than the
    // page to learn whether there is a next one.
    const rows = await this.txHost.tx
      .select()
      .from(users)
      .where(cursor ? gt(users.id, cursor) : undefined)
      .orderBy(asc(users.id))
      .limit(limit + 1);
    return toPage(rows, limit);
  }

  async setPasswordHash(id: string, passwordHash: string): Promise<void> {
    await this.txHost.tx
      .update(users)
      .set({ passwordHash })
      .where(eq(users.id, id));
  }

  /**
   * One conditional write: `false` when the hash is no longer `currentHash`,
   * changed by another request since it was read.
   */
  async replacePasswordHash(
    id: string,
    currentHash: string,
    passwordHash: string,
  ): Promise<boolean> {
    const updated = await this.txHost.tx
      .update(users)
      .set({ passwordHash })
      .where(and(eq(users.id, id), eq(users.passwordHash, currentHash)))
      .returning({ id: users.id });
    return updated.length === 1;
  }

  async setName(id: string, name: string): Promise<User | undefined> {
    const [updated] = await this.txHost.tx
      .update(users)
      .set({ name })
      .where(eq(users.id, id))
      .returning();
    return updated;
  }

  /**
   * Writes the key of the photo, `null` for none, and returns the one the
   * row held; `undefined` when there is no such account. The row stays
   * locked until the transaction ends, so two writes read the key one after
   * the other: the file of each previous key is deleted once.
   */
  async setPhotoKey(
    id: string,
    photoKey: string | null,
  ): Promise<{ previousKey: string | null; user: User } | undefined> {
    const [current] = await this.txHost.tx
      .select({ photoKey: users.photoKey })
      .from(users)
      .where(eq(users.id, id))
      .for('update');
    if (!current) return undefined;
    const [user] = await this.txHost.tx
      .update(users)
      .set({ photoKey })
      .where(eq(users.id, id))
      .returning();
    return { previousKey: current.photoKey, user };
  }

  async setEmailVerified(id: string, email: string): Promise<boolean> {
    // One conditional write: a link mailed to an address the user has since
    // changed verifies nothing.
    const updated = await this.txHost.tx
      .update(users)
      .set({ emailVerified: true })
      .where(and(eq(users.id, id), eq(users.email, email)))
      .returning({ id: users.id });
    return updated.length === 1;
  }

  /**
   * `undefined` when there is no such account. Its memberships go, its tasks
   * lose their author and its invitations who sent them: the foreign keys.
   * Resolves the key of the photo the row held, whose file is then the
   * caller's to delete.
   */
  async delete(id: string): Promise<{ photoKey: string | null } | undefined> {
    const [deleted] = await this.txHost.tx
      .delete(users)
      .where(eq(users.id, id))
      .returning({ photoKey: users.photoKey });
    return deleted;
  }

  async setRoleByEmail(
    email: string,
    role: UserRole,
  ): Promise<User | undefined> {
    const [updated] = await this.txHost.tx
      .update(users)
      .set({ role })
      .where(eq(users.email, email))
      .returning();
    return updated;
  }
}
