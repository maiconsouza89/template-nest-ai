import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { sql } from 'drizzle-orm';
import type { Database } from './database.js';

/** Tells whether the database answers. Used by the readiness check. */
@Injectable()
export class DatabaseProbe {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  async ping(): Promise<void> {
    await this.db.execute(sql`SELECT 1`);
  }
}
