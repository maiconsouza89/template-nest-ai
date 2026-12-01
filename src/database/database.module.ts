import { Module } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { DrizzleModule, type DrizzleModuleOptions } from '@nestjs/drizzle';
import { drizzle } from 'drizzle-orm/node-postgres';
import { databaseConfig } from '../config/database.config.js';
import { DatabaseProbe } from './database.probe.js';

// How long a query waits for a connection, new or free in the pool, before it
// fails. Without it a request hangs for as long as the database is unreachable.
const CONNECTION_TIMEOUT_MS = 5_000;

/**
 * The options `DrizzleModule` is registered with. A provider of its own so
 * that tests can replace it with `{ db }`, a database they created.
 */
export const DATABASE_OPTIONS = Symbol('DATABASE_OPTIONS');

@Module({
  providers: [
    {
      provide: DATABASE_OPTIONS,
      inject: [databaseConfig.KEY],
      useFactory: (config: ConfigType<typeof databaseConfig>) => ({
        drizzle,
        connection: {
          connectionString: config.url,
          connectionTimeoutMillis: CONNECTION_TIMEOUT_MS,
        },
      }),
    },
  ],
  exports: [DATABASE_OPTIONS],
})
class DatabaseOptionsModule {}

/**
 * Registers the PostgreSQL database. Inject it with `@InjectDrizzle()` in a
 * repository or store. The pool connects on the first query and is closed by
 * `app.close()`. Migrations are never applied here: run `npm run db:migrate`.
 */
@Module({
  imports: [
    DrizzleModule.forRootAsync({
      imports: [DatabaseOptionsModule],
      inject: [DATABASE_OPTIONS],
      useFactory: (options: DrizzleModuleOptions) => options,
    }),
  ],
  providers: [DatabaseProbe],
  exports: [DatabaseProbe],
})
export class DatabaseModule {}
