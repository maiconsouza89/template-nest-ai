import { randomUUID } from 'node:crypto';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { inject } from 'vitest';
import { connectionOptions } from '../../src/database/connection.js';
import type { Database } from '../../src/database/database.js';

/** The migrated database every test database is cloned from. */
export const MODEL_DATABASE = 'model';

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
  const pool = new Pool(connectionOptions(url));
  try {
    await use(pool);
  } finally {
    await pool.end();
  }
}

async function cloneModel(): Promise<string> {
  const url = inject('postgresUrl');
  const name = `test_${randomUUID().replaceAll('-', '')}`;
  await withPool(url, (admin) =>
    admin.query(`CREATE DATABASE "${name}" TEMPLATE "${MODEL_DATABASE}"`),
  );
  return databaseUrl(url, name);
}

// One per test file: Vitest gives every file its own copy of this module.
let fileDatabaseUrl: Promise<string> | undefined;

/**
 * The URL of the current test file's database: a clone of the migrated model,
 * created on the first call. It goes away with the container.
 */
export function testDatabaseUrl(): Promise<string> {
  fileDatabaseUrl ??= cloneModel();
  return fileDatabaseUrl;
}

/**
 * The current test file's database, over a new pool of several connections,
 * so concurrent calls really race. End it in `afterAll` with `db.$client.end()`.
 */
export async function createTestDatabase(): Promise<Database> {
  return drizzle({
    client: new Pool(connectionOptions(await testDatabaseUrl())),
  });
}
