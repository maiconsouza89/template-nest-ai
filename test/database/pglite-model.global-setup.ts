import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { PGlite } from '@electric-sql/pglite';
import { createPgConfig } from '@electric-sql/pglite/node-postgres';
import { Pool } from 'pg';
import type { TestProject } from 'vitest/node';
import { withDeadline } from './deadline.js';
import { applyMigrations } from './migrations.js';

// It takes a few seconds; far more means it is stuck.
const BUILD_DEADLINE_MS = 60_000;

declare module 'vitest' {
  export interface ProvidedContext {
    /** File with the data directory of the migrated model database. */
    pgliteModel: string;
  }
}

/**
 * Runs once per project in a test run: creates a PGlite database, applies the migrations
 * and saves it to a file. Each test file then loads its own copy of that file
 * (`createTestDatabase`), which is much faster than creating and migrating a
 * database per file.
 */
async function buildModel(project: TestProject) {
  const pglite = new PGlite();
  // Dumping an instance that is still starting never finishes.
  await pglite.waitReady;
  const pool = new Pool(createPgConfig(pglite));
  await applyMigrations(pool);
  await pool.end();
  // Uncompressed: the file lives for one run and loads faster this way.
  const model = await pglite.dumpDataDir('none');
  await pglite.close();

  const dir = await mkdtemp(join(tmpdir(), 'pglite-model-'));
  const file = join(dir, 'model.tar');
  await writeFile(file, model.stream());
  project.provide('pgliteModel', file);

  return () => rm(dir, { recursive: true, force: true });
}

export default (project: TestProject) =>
  withDeadline('The PGlite model database', BUILD_DEADLINE_MS, () =>
    buildModel(project),
  );
