import { Module } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { DrizzleModule, getDrizzleToken } from '@nestjs/drizzle';
import { ClsPluginTransactional } from '@nestjs-cls/transactional';
import { TransactionalAdapterDrizzleOrm } from '@nestjs-cls/transactional-adapter-drizzle-orm';
import { drizzle } from 'drizzle-orm/node-postgres';
import { ClsModule } from 'nestjs-cls';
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
    // Carries the transaction of `@Transactional()` to every repository and
    // store called inside it, through `AsyncLocalStorage`. Global, like the
    // client: they inject `TransactionHost` without importing this module.
    ClsModule.forRoot({
      global: true,
      plugins: [
        new ClsPluginTransactional({
          // No `imports`: the module of `@nestjs/drizzle` that provides the
          // client is global, so the plugin resolves the token as it is.
          adapter: new TransactionalAdapterDrizzleOrm({
            drizzleInstanceToken: getDrizzleToken(),
          }),
        }),
      ],
    }),
  ],
  providers: [DatabaseProbe],
  exports: [DatabaseProbe],
})
export class DatabaseModule {}
