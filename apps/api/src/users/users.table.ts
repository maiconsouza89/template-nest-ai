import { sql } from 'drizzle-orm';
import {
  boolean,
  check,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';

export const USER_ROLES = ['user', 'admin'] as const;
export type UserRole = (typeof USER_ROLES)[number];

/** The unique constraint on `users.email`, as PostgreSQL names it in errors. */
export const USERS_EMAIL_UNIQUE = 'users_email_unique';

export const users = pgTable(
  'users',
  {
    id: uuid()
      .primaryKey()
      .default(sql`uuidv7()`),
    // Stored in lower case (`UsersService` normalizes it), so the unique
    // constraint also catches the same address written with other casing.
    email: text().notNull().unique(USERS_EMAIL_UNIQUE),
    // What the person is called. `null` for an account from before names,
    // until it sets one; once set, it never goes back to empty.
    name: text(),
    passwordHash: text('password_hash').notNull(),
    emailVerified: boolean('email_verified').notNull().default(false),
    role: text({ enum: USER_ROLES }).notNull().default('user'),
    // The bucket key of the photo (`photos/<uuid>.webp`); `null` without one.
    // Responses carry the URL, built from it.
    photoKey: text('photo_key'),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    // Set by every UPDATE made through Drizzle, with the clock of the database.
    updatedAt: timestamp('updated_at', { withTimezone: true })
      .notNull()
      .defaultNow()
      .$onUpdate(() => sql`now()`),
  },
  (table) => [
    check(
      'users_email_lower_check',
      sql`${table.email} = lower(${table.email})`,
    ),
    check(
      'users_role_check',
      sql`${table.role} in (${sql.raw(USER_ROLES.map((role) => `'${role}'`).join(', '))})`,
    ),
  ],
);

export type User = typeof users.$inferSelect;

/** An account inside another resource: an author, a member, who invited. */
export type Person = Pick<User, 'id' | 'email' | 'name' | 'photoKey'>;
