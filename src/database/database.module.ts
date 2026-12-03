import { Module } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { DrizzleModule } from '@nestjs/drizzle';
import { drizzle } from 'drizzle-orm/node-postgres';
import { databaseConfig } from '../config/database.config.js';
import { DatabaseProbe } from './database.probe.js';

// Migrations are never applied here: `npm run db:migrate`, or
// `npm run db:migrate:release` in the production image.
@Module({
  imports: [
    DrizzleModule.forRootAsync({
      inject: [databaseConfig.KEY],
      useFactory: (config: ConfigType<typeof databaseConfig>) => ({
        drizzle,
        connection: {
          connectionString: config.url,
          // Without it a request hangs for as long as the database is unreachable.
          connectionTimeoutMillis: 5_000,
        },
      }),
    }),
  ],
  providers: [DatabaseProbe],
  exports: [DatabaseProbe],
})
export class DatabaseModule {}
