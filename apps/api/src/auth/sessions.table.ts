import { sql } from 'drizzle-orm';
import {
  check,
  index,
  jsonb,
  pgTable,
  text,
  timestamp,
} from 'drizzle-orm/pg-core';

const instant = (name: string) => timestamp(name, { withTimezone: true });

/** The second factor of a session: none, waiting for one, or checked. */
export const SESSION_MFA_STATES = ['pending', 'verified'] as const;

// The package's `SessionRecord`: one row per browser signed in. Every time
// comes from its clock, not the database's.
export const sessions = pgTable(
  'sessions',
  {
    // SHA-256 of the token: the token itself only exists in the cookie.
    id: text().primaryKey(),
    // No foreign key: the package owns this id, a string. Sessions of a
    // deleted user stay until they expire, and authenticate nobody.
    userId: text('user_id').notNull(),
    createdAt: instant('created_at').notNull(),
    // The absolute expiry: activity never moves it.
    expiresAt: instant('expires_at').notNull(),
    // Moved by activity, at most once per `touchInterval`: the idle expiry
    // counts from it.
    lastActiveAt: instant('last_active_at').notNull(),
    mfa: text({ enum: SESSION_MFA_STATES }),
    metadata: jsonb().$type<Record<string, unknown>>(),
  },
  (table) => [
    index('sessions_user_id_index').on(table.userId),
    check(
      'sessions_mfa_check',
      sql`${table.mfa} in (${sql.raw(SESSION_MFA_STATES.map((state) => `'${state}'`).join(', '))})`,
    ),
    // For the deletes of expired sessions.
    index('sessions_expires_at_index').on(table.expiresAt),
  ],
);
