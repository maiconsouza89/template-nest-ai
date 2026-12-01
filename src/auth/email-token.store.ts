import {
  AuthenticationStorage,
  type EmailTokenPurpose,
  type EmailTokenRecord,
  type EmailTokenStore,
} from '@nestjs/authentication';
import { Injectable, Logger } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, desc, eq, gt, inArray, lte, ne } from 'drizzle-orm';
import type { Database } from '../database/database.js';
import { emailTokens } from './email-tokens.table.js';

// How many rows one save deletes at most, in each housekeeping step.
const SWEEP_BATCH = 100;

/**
 * Keeps the email verification and password reset tokens in PostgreSQL, so a
 * link survives a restart and works on every instance. It registers itself as
 * the `emailTokens` source of `@nestjs/authentication`; nothing else calls
 * it. The package's contract suite checks the rules of each method.
 */
@Injectable()
export class DrizzleEmailTokenStore implements EmailTokenStore {
  private readonly logger = new Logger(DrizzleEmailTokenStore.name);

  /**
   * The most unused tokens kept for each purpose. Anyone can ask for a link,
   * so without a cap the table would grow as fast as requests come.
   */
  maxPending = 10_000;

  constructor(
    @InjectDrizzle() private readonly db: Database,
    storage: AuthenticationStorage,
  ) {
    storage.registerSource({ emailTokens: this });
  }

  async saveEmailToken(record: EmailTokenRecord): Promise<void> {
    // The record has the shape of the table.
    await this.db.insert(emailTokens).values(record);
    // Housekeeping: the token is saved, so a failure here must not fail the
    // request. The next save tries again.
    await this.keepBounded(record).catch((error: unknown) => {
      this.logger.warn('Could not delete old email tokens', error);
    });
  }

  async consumeEmailToken(
    id: string,
    purpose: EmailTokenPurpose,
  ): Promise<EmailTokenRecord | undefined> {
    // One statement: of several concurrent calls, the database lets exactly
    // one delete the row, and only that one gets it back.
    const [row] = await this.db
      .delete(emailTokens)
      .where(and(eq(emailTokens.id, id), eq(emailTokens.purpose, purpose)))
      .returning();
    if (!row) return undefined;
    const { fingerprint, ...record } = row;
    // The contract wants optional fields absent, never `null`.
    return { ...record, ...(fingerprint && { fingerprint }) };
  }

  async deleteUserEmailTokens(
    userId: string,
    purpose: EmailTokenPurpose,
  ): Promise<void> {
    await this.db
      .delete(emailTokens)
      .where(
        and(eq(emailTokens.userId, userId), eq(emailTokens.purpose, purpose)),
      );
  }

  /**
   * How many tokens of the purpose the user has that were not used and have
   * not expired at `now`. Not part of the package's contract: the app asks,
   * to bound the emails one account can be sent.
   */
  countPendingEmailTokens(
    userId: string,
    purpose: EmailTokenPurpose,
    now: Date,
  ): Promise<number> {
    return this.db.$count(
      emailTokens,
      and(
        eq(emailTokens.userId, userId),
        eq(emailTokens.purpose, purpose),
        gt(emailTokens.expiresAt, now),
      ),
    );
  }

  /**
   * Drops the tokens of the saved one's purpose that expired and, past the
   * cap, the ones that expire first; never the one just saved, which may be a
   * link given back after a failed use. A batch per save, so no request pays
   * for a backlog. Rows another save is already deleting are skipped, so
   * concurrent saves neither wait for each other nor deadlock.
   */
  private async keepBounded(saved: EmailTokenRecord): Promise<void> {
    const others = and(
      eq(emailTokens.purpose, saved.purpose),
      ne(emailTokens.id, saved.id),
    );
    const expired = this.db
      .select({ id: emailTokens.id })
      .from(emailTokens)
      .where(and(others, lte(emailTokens.expiresAt, saved.createdAt)))
      .orderBy(asc(emailTokens.expiresAt))
      .limit(SWEEP_BATCH)
      .for('update', { skipLocked: true });
    await this.db.delete(emailTokens).where(inArray(emailTokens.id, expired));
    // The saved token takes one place of the cap.
    const overTheCap = this.db
      .select({ id: emailTokens.id })
      .from(emailTokens)
      .where(others)
      .orderBy(desc(emailTokens.expiresAt), desc(emailTokens.id))
      .limit(SWEEP_BATCH)
      .offset(this.maxPending - 1)
      .for('update', { skipLocked: true });
    await this.db
      .delete(emailTokens)
      .where(inArray(emailTokens.id, overTheCap));
  }
}
