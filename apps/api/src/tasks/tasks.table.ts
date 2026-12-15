import { sql } from 'drizzle-orm';
import {
  check,
  foreignKey,
  index,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from 'drizzle-orm/pg-core';
import {
  organizationMembers,
  organizations,
} from '../organizations/organizations.table.js';
import { users } from '../users/users.table.js';

export const TASK_STATUSES = ['todo', 'doing', 'done'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

/** The unique constraint on a title per organization, as PostgreSQL names it in errors. */
export const TASKS_ORGANIZATION_TITLE_UNIQUE =
  'tasks_organization_id_title_unique';

/**
 * The foreign key of a task to its organization, as PostgreSQL names it in
 * errors: broken by a task written while the organization is deleted.
 */
export const TASKS_ORGANIZATION_FKEY =
  'tasks_organization_id_organizations_id_fkey';

/**
 * The foreign key that keeps the assignee a member of the organization of the
 * task, as PostgreSQL names it in errors.
 */
export const TASKS_ASSIGNEE_MEMBERSHIP_FKEY = 'tasks_assignee_membership_fkey';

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
    // Who does it: a member of the organization, or nobody. See the foreign
    // key below.
    assigneeId: uuid('assignee_id'),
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
    // The assignee is a member: an account that is not, or none, breaks this
    // key. When the membership goes (leaving, being removed, the account
    // deleted), PostgreSQL empties `assignee_id` only, in the same statement:
    // the migration lists the column, which Drizzle cannot express.
    foreignKey({
      name: TASKS_ASSIGNEE_MEMBERSHIP_FKEY,
      columns: [table.organizationId, table.assigneeId],
      foreignColumns: [
        organizationMembers.organizationId,
        organizationMembers.userId,
      ],
    }).onDelete('set null'),
    // For the action of that key when a membership goes.
    index('tasks_organization_id_assignee_id_index').on(
      table.organizationId,
      table.assigneeId,
    ),
    // The `due` order: nearest due date first, the tasks without one last.
    index('tasks_organization_id_due_at_id_index').on(
      table.organizationId,
      table.dueAt,
      table.id,
    ),
    check(
      'tasks_status_check',
      sql`${table.status} in (${sql.raw(TASK_STATUSES.map((status) => `'${status}'`).join(', '))})`,
    ),
  ],
);

export type Task = typeof tasks.$inferSelect;
