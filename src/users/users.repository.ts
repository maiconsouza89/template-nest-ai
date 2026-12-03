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

@Injectable()
export class UsersRepository {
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
        throw new EmailAlreadyRegisteredError(error);
      }
      throw error;
    }
  }

  async findById(id: string): Promise<User | undefined> {
    const [user] = await this.db.select().from(users).where(eq(users.id, id));
    return user;
  }

  // `email` as stored: in lower case.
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
