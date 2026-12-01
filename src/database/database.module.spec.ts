import type { ConfigType } from '@nestjs/config';
import { getDrizzleToken } from '@nestjs/drizzle';
import { Test } from '@nestjs/testing';
import type { NodePgDatabase } from 'drizzle-orm/node-postgres';
import type { Pool } from 'pg';
import { AppConfigModule } from '../config/config.module.js';
import { databaseConfig } from '../config/database.config.js';
import { DatabaseModule } from './database.module.js';

type Database = NodePgDatabase & { $client: Pool };

describe('DatabaseModule', () => {
  it('registers a lazy pool for the configured URL and closes it with the app', async () => {
    const moduleRef = await Test.createTestingModule({
      imports: [AppConfigModule, DatabaseModule],
    }).compile();
    const db = moduleRef.get<Database>(getDrizzleToken(), { strict: false });
    const { url } = moduleRef.get<ConfigType<typeof databaseConfig>>(
      databaseConfig.KEY,
    );

    expect(db.$client.options.connectionString).toBe(url);
    expect(db.$client.options.connectionTimeoutMillis).toBe(5_000);
    // Booting neither connects nor migrates: no database is up in this test.
    expect(db.$client.totalCount).toBe(0);
    expect(db.$client.ended).toBe(false);

    await moduleRef.close();

    expect(db.$client.ended).toBe(true);
  });
});
