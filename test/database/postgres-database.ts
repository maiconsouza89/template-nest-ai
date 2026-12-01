import { randomUUID } from 'node:crypto';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { inject } from 'vitest';
import type { Database } from '../../src/database/database.js';

/** The same server, another database. */
export function databaseUrl(url: string, database: string): string {
  const copy = new URL(url);
  copy.pathname = database;
  return copy.toString();
}

/** Runs `use` with a pool that is ended afterwards. */
export async function withPool(
  url: string,
  use: (pool: Pool) => Promise<unknown>,
): Promise<void> {
  const pool = new Pool({ connectionString: url });
  try {
    await use(pool);
  } finally {
    await pool.end();
  }
}

/**
 * A new database on a real PostgreSQL server, for the `concurrency` project:
 * a clone of the migrated model, reached through a pool of several
 * connections, so statements really run at the same time. End the pool when
 * the suite ends (`db.$client.end()`). The database itself is dropped when
 * the run ends.
 */
export async function createPostgresDatabase(): Promise<Database> {
  const { url, model, prefix } = inject('postgres');
  const name = `${prefix}${randomUUID().replaceAll('-', '')}`;
  await withPool(url, (admin) =>
    admin.query(`CREATE DATABASE "${name}" TEMPLATE "${model}"`),
  );
  return drizzle({
    client: new Pool({ connectionString: databaseUrl(url, name) }),
  });
}
