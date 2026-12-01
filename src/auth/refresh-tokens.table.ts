import { index, jsonb, pgTable, text, timestamp } from 'drizzle-orm/pg-core';

const instant = (name: string) => timestamp(name, { withTimezone: true });

/**
 * The refresh tokens `TokenService` issued, spent ones included: a spent
 * token that comes back is how a stolen one is noticed. The shape is the
 * `RefreshTokenRecord` of `@nestjs/authentication`, and every time comes from
 * its clock, never from the database's.
 */
export const refreshTokens = pgTable(
  'refresh_tokens',
  {
    // SHA-256 of the token: the token itself is never stored.
    id: text().primaryKey(),
    // Every rotation stays in the family of the sign-in that started it.
    familyId: text('family_id').notNull(),
    // No foreign key: the package owns this id, a string. Tokens of a deleted
    // user stay until the family expires, and authenticate nobody.
    userId: text('user_id').notNull(),
    createdAt: instant('created_at').notNull(),
    expiresAt: instant('expires_at').notNull(),
    familyExpiresAt: instant('family_expires_at').notNull(),
    usedAt: instant('used_at'),
    claims: jsonb().$type<Record<string, unknown>>(),
  },
  (table) => [
    index('refresh_tokens_family_id_index').on(table.familyId),
    index('refresh_tokens_user_id_index').on(table.userId),
    index('refresh_tokens_family_expires_at_index').on(table.familyExpiresAt),
  ],
);

/**
 * The revoked families. A table of its own, so a token saved after the
 * revocation (by a refresh that lost the race to a reuse) is revoked too,
 * with no lock.
 */
export const revokedRefreshTokenFamilies = pgTable(
  'revoked_refresh_token_families',
  {
    familyId: text('family_id').primaryKey(),
    // When the family's tokens expire anyway, and the row can go.
    expiresAt: instant('expires_at').notNull(),
  },
  (table) => [
    index('revoked_refresh_token_families_expires_at_index').on(
      table.expiresAt,
    ),
  ],
);
