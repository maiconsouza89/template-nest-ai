import { join } from 'node:path';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import type { Pool } from 'pg';

// The folder the `db:generate` script writes to (`out` in drizzle.config.ts).
// It sits two levels up from this file in `src/` and in `dist/` alike, so the
// path holds in development, in the tests and in the production image.
const MIGRATIONS_FOLDER = join(import.meta.dirname, '../../drizzle');

/**
 * Applies the versioned migrations that are still pending, the same SQL and
 * the same record (`drizzle.__drizzle_migrations`) as the `db:migrate` script.
 */
export async function applyMigrations(pool: Pool): Promise<void> {
  await migrate(drizzle({ client: pool }), {
    migrationsFolder: MIGRATIONS_FOLDER,
  });
}
