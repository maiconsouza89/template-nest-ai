import { Injectable } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { sql } from 'drizzle-orm';
import type { Database } from './database.js';

/** Tells whether the database answers. Used by the readiness check. */
@Injectable()
export class DatabaseProbe {
  constructor(@InjectDrizzle() private readonly db: Database) {}

  /**
   * Rejects when the database cannot be reached or does not answer, with the
   * error of the driver (connection refused, timeout): Drizzle's own only
   * names the query.
   */
  async ping(): Promise<void> {
    try {
      await this.db.execute(sql`SELECT 1`);
    } catch (error) {
      throw error instanceof Error && error.cause instanceof Error
        ? error.cause
        : error;
    }
  }
}
