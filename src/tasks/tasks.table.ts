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
import { users } from '../users/users.table.js';

export const TASK_STATUSES = ['todo', 'doing', 'done'] as const;
export type TaskStatus = (typeof TASK_STATUSES)[number];

/** The unique constraint on a title per owner, as PostgreSQL names it in errors. */
export const TASKS_OWNER_TITLE_UNIQUE = 'tasks_owner_id_title_unique';

export const tasks = pgTable(
  'tasks',
  {
    id: uuid()
      .primaryKey()
      .default(sql`uuidv7()`),
    // The tasks of a deleted user go with the account.
    ownerId: uuid('owner_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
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
    unique(TASKS_OWNER_TITLE_UNIQUE).on(table.ownerId, table.title),
    // Every query is scoped by owner, and the list walks the ids in order.
    index('tasks_owner_id_id_index').on(table.ownerId, table.id),
    check(
      'tasks_status_check',
      sql`${table.status} in (${sql.raw(TASK_STATUSES.map((status) => `'${status}'`).join(', '))})`,
    ),
  ],
);

export type Task = typeof tasks.$inferSelect;
