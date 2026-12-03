import { PostgreSqlContainer } from '@testcontainers/postgresql';
import type { TestProject } from 'vitest/node';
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

/**
 * Runs once per project in a test run: starts PostgreSQL in a container and
 * migrates the model database each test file clones (`testDatabaseUrl`).
 */
export default async function startPostgres(project: TestProject) {
  const container = await new PostgreSqlContainer(IMAGE)
    .withDatabase('postgres')
    .start();
  try {
    const url = container.getConnectionUri();
    await withPool(url, (admin) =>
      admin.query(`CREATE DATABASE "${MODEL_DATABASE}"`),
    );
    // PostgreSQL refuses to clone a database that has connections.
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
