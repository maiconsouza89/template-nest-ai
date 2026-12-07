import { sql } from 'drizzle-orm';
import {
  check,
  index,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import { organizations } from '../organizations/organizations.table.js';
import { users } from '../users/users.table.js';

export const TASK_STATUSES = ['todo', 'doing', 'done'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

/** The unique constraint on a title per organization, as PostgreSQL names it in errors. */
export const TASKS_ORGANIZATION_TITLE_UNIQUE =
  'tasks_organization_id_title_unique';

export const tasks = pgTable(
  'tasks',
  {
    id: uuid()
      .primaryKey()
      .default(sql`uuidv7()`),
    // A task belongs to its organization, and goes with it.
    organizationId: uuid('organization_id')
      .notNull()
      .references(() => organizations.id, { onDelete: 'cascade' }),
    // Who created it. The task stays when they leave the organization, and
    // loses its author when their account is deleted.
    createdBy: uuid('created_by').references(() => users.id, {
      onDelete: 'set null',
    }),
    title: text().notNull(),
    description: text(),
    status: text({ enum: TASK_STATUSES }).notNull().default('todo'),
    dueAt: timestamp('due_at', { withTimezone: true }),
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
    // Example of a unique violation answered as 409: drop it in a project that does not need it.
    unique(TASKS_ORGANIZATION_TITLE_UNIQUE).on(
      table.organizationId,
      table.title,
    ),
    // Every query is scoped by organization, and the list walks the ids in order.
    index('tasks_organization_id_id_index').on(table.organizationId, table.id),
    // Deleting an account nulls the author of its tasks: found by this index.
    index('tasks_created_by_index').on(table.createdBy),
    check(
      'tasks_status_check',
      sql`${table.status} in (${sql.raw(TASK_STATUSES.map((status) => `'${status}'`).join(', '))})`,
    ),
  ],
);

export type Task = typeof tasks.$inferSelect;
