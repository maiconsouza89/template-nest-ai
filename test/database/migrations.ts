import { existsSync } from 'node:fs';
import { join } from 'node:path';
import { drizzle } from 'drizzle-orm/node-postgres';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import type { Pool } from 'pg';

// The folder `npm run db:generate` writes to (`out` in drizzle.config.ts),
// wherever the tests are started from.
const MIGRATIONS_FOLDER = join(import.meta.dirname, '../../drizzle');

/** Applies the versioned migrations, the same SQL `npm run db:migrate` runs. */
export async function applyMigrations(pool: Pool): Promise<void> {
  // The folder is created by the first `npm run db:generate`.
  if (!existsSync(MIGRATIONS_FOLDER)) return;
  await migrate(drizzle({ client: pool }), {
    migrationsFolder: MIGRATIONS_FOLDER,
  });
}
