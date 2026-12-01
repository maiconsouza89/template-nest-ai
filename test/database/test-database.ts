import { openAsBlob } from 'node:fs';
import { PGlite } from '@electric-sql/pglite';
import { createPgConfig } from '@electric-sql/pglite/node-postgres';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { inject } from 'vitest';
import type { Database } from '../../src/database/database.js';

// PGlite has a single connection. Code that queries outside a transaction it
// holds open would wait forever for a second one: fail the test instead.
const CONNECTION_TIMEOUT_MS = 5_000;

// One per test file: Vitest gives every file its own copy of this module.
let database: Promise<Database> | undefined;

async function loadModel(): Promise<Database> {
  const pglite = new PGlite({
    loadDataDir: await openAsBlob(inject('pgliteModel')),
  });
  // Paid here, not by the first query: on a busy machine the load can outlast
  // a timeout of the code under test, such as the one of `GET /ready`.
  await pglite.waitReady;
  const config = Object.assign(createPgConfig(pglite), {
    connectionTimeoutMillis: CONNECTION_TIMEOUT_MS,
  });
  return drizzle({ client: new Pool(config) });
}

/**
 * The database of the current test file, for the `int` and `e2e` projects:
 * PostgreSQL running in-process (PGlite), with the migrations applied. It
 * starts as a copy of the model built once per run, so files never see each
 * other's rows.
 *
 * Every call in a file returns the same database, over one pool: PGlite has
 * a single session, and a second pool would mix its queries with the first's.
 * So never end the pool; it goes away with the file. It has the type the app
 * injects, so a repository takes it as is:
 * `new UsersRepository(await createTestDatabase())`.
 */
export function createTestDatabase(): Promise<Database> {
  database ??= loadModel();
  return database;
}
