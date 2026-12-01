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
      const cause = error instanceof Error ? error.cause : undefined;
      if (!(cause instanceof Error)) throw error;
      // What `pg` throws when the host has several addresses (IPv6 and IPv4)
      // and none connects: the reasons are inside, the message is empty.
      if (cause instanceof AggregateError) {
        const reasons = cause.errors.map((reason: unknown) =>
          reason instanceof Error ? reason.message : String(reason),
        );
        throw new Error(reasons.join('; '), { cause });
      }
      throw cause;
    }
  }
}
