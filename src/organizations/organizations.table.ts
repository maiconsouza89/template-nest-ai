import { sql } from 'drizzle-orm';
import {
  check,
  index,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core';
import { users } from '../users/users.table.js';

/** The role of a member in an organization. `users.role` gives nothing here. */
export const ORGANIZATION_ROLES = ['owner', 'admin', 'member'] as const;
export type OrganizationRole = (typeof ORGANIZATION_ROLES)[number];

export const organizations = pgTable('organizations', {
  id: uuid()
    .primaryKey()
    .default(sql`uuidv7()`),
  name: text().notNull(),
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
    // Also the index of the members of an organization, walked by user id.
    primaryKey({ columns: [table.organizationId, table.userId] }),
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

export type Organization = typeof organizations.$inferSelect;
