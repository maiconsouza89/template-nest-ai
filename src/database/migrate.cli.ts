import type { ConfigType } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import { Pool } from 'pg';
import { databaseConfig } from '../config/database.config.js';
import { connectionOptions } from './connection.js';
import { applyMigrations } from './migrations.js';

type Output = Pick<Console, 'log' | 'error'>;

// Any number, as long as every release step asks for the same one.
const MIGRATION_LOCK = 4_815_162_342;

/** What the process exits with. */
export const EXIT = { ok: 0, failed: 1 } as const;

/**
 * `npm run db:migrate:release`: applies the pending migrations with the
 * compiled code and the production dependencies only, so it runs in the
 * production image, where Drizzle Kit (`npm run db:migrate`) is not installed.
 * Run it once per release, before the new instances start: the app never
 * migrates at boot. Resolves with the exit code.
 */
export async function migrateForRelease(
  migrate: () => Promise<void>,
  output: Output = console,
): Promise<number> {
  try {
    await migrate();
    output.log('Migrations are up to date.');
    return EXIT.ok;
  } catch (error) {
    // Invalid environment, database unreachable, SQL that failed: the release
    // must stop here.
    output.error('db:migrate:release failed.', error);
    return EXIT.failed;
  }
}

async function readDatabaseUrl(): Promise<string> {
  // Imported here because importing it already validates the environment.
  const { AppConfigModule } = await import('../config/config.module.js');
  // The configuration alone: it loads `.env` and validates every variable, so
  // a release with an invalid environment stops before any instance starts.
  const app = await NestFactory.createApplicationContext(AppConfigModule, {
    logger: false,
    // Reject instead of exiting, so `migrateForRelease` reports the failure.
    abortOnError: false,
  });
  try {
    return app.get<ConfigType<typeof databaseConfig>>(databaseConfig.KEY).url;
  } finally {
    await app.close();
  }
}

// Only when run as a program, not when a test imports `migrateForRelease`.
if (import.meta.main) {
  process.exitCode = await migrateForRelease(async () => {
    const pool = new Pool(connectionOptions(await readDatabaseUrl()));
    try {
      // Two release steps at the same time would both find the same
      // migrations pending and apply them twice. The lock belongs to this
      // connection: the second step waits here, then finds nothing pending.
      // Closing the connection releases it, also when a migration fails.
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
  });
}
