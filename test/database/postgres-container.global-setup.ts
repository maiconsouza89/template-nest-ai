import { randomUUID } from 'node:crypto';
import { PostgreSqlContainer } from '@testcontainers/postgresql';
import type { TestProject } from 'vitest/node';
import { applyMigrations } from './migrations.js';
import { databaseUrl, withPool } from './postgres-database.js';

declare module 'vitest' {
  export interface ProvidedContext {
    postgres: {
      /** URL of the container's maintenance database (`postgres`). */
      url: string;
      /** The migrated database every test database is cloned from. */
      model: string;
      /** Start of the name of every test database of this run. */
      prefix: string;
    };
  }
}

// The version of docker-compose.yml and of production.
const IMAGE = 'postgres:19';

/**
 * Runs once per test run: starts PostgreSQL in a container and migrates a
 * model database, which each test file clones (`createPostgresDatabase`).
 * On a developer machine the container is kept between runs, so only the
 * first run pays for the start; CI gets a new one and removes it at the end.
 */
export default async function setup(project: TestProject) {
  // Test tooling runs outside Nest, so it reads the environment directly.
  const reuse = !process.env.CI;
  const definition = new PostgreSqlContainer(IMAGE).withDatabase('postgres');
  const container = await (reuse ? definition.withReuse() : definition).start();
  const url = container.getConnectionUri();

  // Two runs can share the kept container (two worktrees, two terminals):
  // every database carries the id of its run, and a run only drops its own.
  const run = `run_${randomUUID().slice(0, 8)}_`;
  const model = `${run}model`;
  await withPool(url, (admin) => admin.query(`CREATE DATABASE "${model}"`));
  // The pool is closed before any file clones the model: PostgreSQL refuses to
  // copy a database that has connections.
  await withPool(databaseUrl(url, model), applyMigrations);

  project.provide('postgres', { url, model, prefix: `${run}test_` });

  return async () => {
    if (!reuse) return container.stop();
    await withPool(url, async (admin) => {
      const { rows } = await admin.query<{ datname: string }>(
        'SELECT datname FROM pg_database WHERE starts_with(datname, $1)',
        [run],
      );
      for (const { datname } of rows) {
        await admin.query(`DROP DATABASE "${datname}" WITH (FORCE)`);
      }
    });
  };
}
