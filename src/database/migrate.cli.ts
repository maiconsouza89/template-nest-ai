import { Pool } from 'pg';
import { loadEnv } from '../config/env.schema.js';
import { applyMigrations } from './migrations.js';

// The `db:migrate:release` script: applies the pending migrations in the
// production image, once per release. A failure exits with 1.

// Any number, as long as every release step asks for the same one.
const MIGRATION_LOCK = 4_815_162_342;

const pool = new Pool({
  connectionString: loadEnv().DATABASE_URL,
  // Fails the release instead of hanging when the database does not answer.
  connectionTimeoutMillis: 5_000,
});
try {
  // Drizzle's migrator has no lock: a second release step waits here, then
  // finds nothing pending. Closing the connection releases the lock.
  const lock = await pool.connect();
  try {
    await lock.query('SELECT pg_advisory_lock($1)', [MIGRATION_LOCK]);
    await applyMigrations(pool);
  } finally {
    lock.release(true);
  }
} finally {
  await pool.end();
}
console.log('Migrations are up to date.');
