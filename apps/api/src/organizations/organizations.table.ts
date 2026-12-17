import { sql } from 'drizzle-orm';
import {
  check,
  index,
  pgTable,
  primaryKey,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import { users } from '../users/users.table.js';

/** The role of a member in an organization. `users.role` gives nothing here. */
export const ORGANIZATION_ROLES = ['owner', 'admin', 'member'] as const;
export type OrganizationRole = (typeof ORGANIZATION_ROLES)[number];

/** The roles an invitation gives: an owner is never invited, but promoted. */
export const INVITATION_ROLES = ['admin', 'member'] as const;
export type InvitationRole = (typeof INVITATION_ROLES)[number];

export const organizations = pgTable('organizations', {
  id: uuid()
    .primaryKey()
    .default(sql`uuidv7()`),
  name: text().notNull(),
  // The bucket key of the logo (`logos/<uuid>.webp`); `null` without one.
  // Responses carry the URL, built from it.
  logoKey: text('logo_key'),
  createdAt: timestamp('created_at', { withTimezone: true })
    .notNull()
    .defaultNow(),
  // Set by every UPDATE made through Drizzle, with the clock of the database.
  updatedAt: timestamp('updated_at', { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => sql`now()`),
});

export const organizationMembers = pgTable(
  'organization_members',
  {
    // A deleted organization takes its members along, and a deleted user
    // leaves every organization.
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    role: text({ enum: ORGANIZATION_ROLES }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (table) => [
    // Also the index of a membership, and of the counts of an organization.
    primaryKey({ columns: [table.organizationId, table.userId] }),
    // The members of an organization, walked in the order they joined.
    index('organization_members_organization_id_created_at_user_id_index').on(
      table.organizationId,
      table.createdAt,
      table.userId,
    ),
    // The organizations of a user, walked by organization id.
    index('organization_members_user_id_organization_id_index').on(
      table.userId,
      table.organizationId,
    ),
    check(
      'organization_members_role_check',
      sql`${table.role} in (${sql.raw(ORGANIZATION_ROLES.map((role) => `'${role}'`).join(', '))})`,
    ),
  ],
);

/**
 * The invitations not accepted yet. Accepting, cancelling or replacing one
 * deletes it: every row is pending, though it may have expired.
 */
export const organizationInvitations = pgTable(
  'organization_invitations',
  {
    id: uuid()
      .primaryKey()
      .default(sql`uuidv7()`),
    // A deleted organization takes its invitations along.
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    // In lower case, as `users.email`: compared with it on acceptance.
    email: text().notNull(),
    role: text({ enum: INVITATION_ROLES }).notNull(),
    // Who sent it. When their account is deleted the invitation stays, the
    // organization's, with no one (`null`).
    invitedBy: uuid('invited_by').references(() => users.id, {
      onDelete: 'set null',
    }),
    // SHA-256 of the token: the token itself only exists in the email.
    tokenHash: text('token_hash').notNull().unique(),
    createdAt: timestamp('created_at', { withTimezone: true })
      .notNull()
      .defaultNow(),
    // Set by the app's clock, which also decides whether it has passed.
    expiresAt: timestamp('expires_at', { withTimezone: true }).notNull(),
  },
  (table) => [
    // One pending invitation per organization and email: inviting again
    // replaces it.
    unique('organization_invitations_organization_id_email_unique').on(
      table.organizationId,
      table.email,
    ),
    check(
      'organization_invitations_email_lower_check',
      sql`${table.email} = lower(${table.email})`,
    ),
    check(
      'organization_invitations_role_check',
      sql`${table.role} in (${sql.raw(INVITATION_ROLES.map((role) => `'${role}'`).join(', '))})`,
    ),
    // The invitations of an organization, walked by id.
    index('organization_invitations_organization_id_id_index').on(
      table.organizationId,
      table.id,
    ),
    // For the `set null` when the account that invited is deleted.
    index('organization_invitations_invited_by_index').on(table.invitedBy),
    // For the deletes of expired invitations.
    index('organization_invitations_expires_at_index').on(table.expiresAt),
  ],
);

export type Organization = typeof organizations.$inferSelect;
export type Invitation = typeof organizationInvitations.$inferSelect;
