import { sql } from 'drizzle-orm';
import { check, index, pgTable, text, timestamp } from 'drizzle-orm/pg-core';

const instant = (name: string) => timestamp(name, { withTimezone: true });

/** What a mailed token proves when it comes back. */
export const EMAIL_TOKEN_PURPOSES = [
  'email-verification',
  'password-reset',
] as const;

/**
 * The tokens sent by email that were not used yet: a used token is deleted.
 * The shape is the `EmailTokenRecord` of `@nestjs/authentication`, and every
 * time comes from its clock, never from the database's.
 */
export const emailTokens = pgTable(
  'email_tokens',
  {
    // SHA-256 of the token: the token itself only exists in the email.
    id: text().primaryKey(),
    purpose: text({ enum: EMAIL_TOKEN_PURPOSES }).notNull(),
    // No foreign key: the package owns this id, a string. Tokens of a deleted
    // user stay until they expire, and prove nothing.
    userId: text('user_id').notNull(),
    // The address the token was sent to, and the only one it works for.
    email: text().notNull(),
    // Password resets: SHA-256 of the password hash when the link was sent.
    fingerprint: text(),
    createdAt: instant('created_at').notNull(),
    expiresAt: instant('expires_at').notNull(),
  },
  (table) => [
    index('email_tokens_user_id_purpose_index').on(table.userId, table.purpose),
    check(
      'email_tokens_purpose_check',
      sql`${table.purpose} in (${sql.raw(EMAIL_TOKEN_PURPOSES.map((purpose) => `'${purpose}'`).join(', '))})`,
    ),
    // For the housekeeping of each save, which works on one purpose.
    index('email_tokens_purpose_expires_at_index').on(
      table.purpose,
      table.expiresAt,
    ),
  ],
);
