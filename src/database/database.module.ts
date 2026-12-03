import { Module } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { DrizzleModule } from '@nestjs/drizzle';
import { drizzle } from 'drizzle-orm/node-postgres';
import { databaseConfig } from '../config/database.config.js';
import { connectionOptions } from './connection.js';
import { DatabaseProbe } from './database.probe.js';

/**
 * Registers the PostgreSQL database. Inject it with `@InjectDrizzle()` in a
 * repository or store. The pool connects on the first query and is closed by
 * `app.close()`. Migrations are never applied here: run `npm run db:migrate`, or
 * `npm run db:migrate:release` in the production image.
 */
@Module({
  imports: [
    DrizzleModule.forRootAsync({
      inject: [databaseConfig.KEY],
      useFactory: (config: ConfigType<typeof databaseConfig>) => ({
        drizzle,
        connection: connectionOptions(config.url),
      }),
    }),
  ],
  providers: [DatabaseProbe],
  exports: [DatabaseProbe],
})
export class DatabaseModule {}
