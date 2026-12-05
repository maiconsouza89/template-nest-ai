import { randomUUID } from 'node:crypto';
import type { INestApplicationContext, ModuleMetadata } from '@nestjs/common';
import { getDrizzleToken } from '@nestjs/drizzle';
import {
  Test,
  type TestingModule,
  type TestingModuleBuilder,
} from '@nestjs/testing';
import { Pool } from 'pg';
import { inject } from 'vitest';
import { AppConfigModule } from '../../src/config/config.module.js';
import { databaseConfig } from '../../src/config/database.config.js';
import { DatabaseModule } from '../../src/database/database.module.js';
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
  const pool = new Pool({ connectionString: url });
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

/** Connects the `DatabaseModule` of `builder` to the current test file's database. */
export function useTestDatabase(
  builder: TestingModuleBuilder,
): TestingModuleBuilder {
  return (
    builder
      .overrideProvider(databaseConfig.KEY)
      // A factory, so only a module that imports the database creates one.
      .useFactory({ factory: async () => ({ url: await testDatabaseUrl() }) })
  );
}

/**
 * The providers of `metadata` (repositories, stores) and the feature modules
 * it imports, over the `DatabaseModule` of the app, connected to the current
 * test file's database. Its pool has several
 * connections, so concurrent calls really race. Get a provider with
 * `module.get()` and the client with `testDatabase(module)`; end the pool in
 * `afterAll` with `module.close()`.
 */
export function createTestDatabaseModule(
  metadata: Pick<ModuleMetadata, 'imports' | 'providers'>,
): Promise<TestingModule> {
  return useTestDatabase(
    Test.createTestingModule({
      imports: [AppConfigModule, DatabaseModule, ...(metadata.imports ?? [])],
      providers: metadata.providers,
    }),
  ).compile();
}

/** The client of a module or app: what a test seeds and reads the tables with. */
export function testDatabase(app: INestApplicationContext): Database {
  return app.get<Database>(getDrizzleToken(), { strict: false });
}
