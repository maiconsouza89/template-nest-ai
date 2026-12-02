import { PostgreSqlContainer } from '@testcontainers/postgresql';
import type { TestProject } from 'vitest/node';
import { withDeadline } from './deadline.js';
import { applyMigrations } from '../../src/database/migrations.js';
import { databaseUrl, MODEL_DATABASE, withPool } from './postgres-database.js';

declare module 'vitest' {
  export interface ProvidedContext {
    /** URL of the container's maintenance database (`postgres`). */
    postgresUrl: string;
  }
}

// The version of docker-compose.yml and of production.
const IMAGE = 'postgres:19';

// The first run on a machine also downloads the image.
const START_DEADLINE_MS = 5 * 60_000;

/**
 * Runs once per test run: starts PostgreSQL in a container and migrates a
 * model database, which each test file clones (`createPostgresDatabase`).
 * The container lives for the run only: it is removed when the run ends, and
 * by Testcontainers itself when the process dies before that.
 */
async function startPostgres(project: TestProject) {
  const container = await new PostgreSqlContainer(IMAGE)
    .withDatabase('postgres')
    .start();
  try {
    const url = container.getConnectionUri();
    await withPool(url, (admin) =>
      admin.query(`CREATE DATABASE "${MODEL_DATABASE}"`),
    );
    // The pool is closed before any file clones the model: PostgreSQL refuses
    // to copy a database that has connections.
    await withPool(databaseUrl(url, MODEL_DATABASE), applyMigrations);
    project.provide('postgresUrl', url);
  } catch (error) {
    // No teardown is registered yet for a setup that fails.
    await container.stop();
    throw error;
  }

  return async () => {
    await container.stop();
  };
}

export default (project: TestProject) =>
  withDeadline('The PostgreSQL container', START_DEADLINE_MS, () =>
    startPostgres(project),
  );
