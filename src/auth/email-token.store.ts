import {
  AuthenticationStorage,
  type EmailTokenPurpose,
  type EmailTokenRecord,
  type EmailTokenStore,
} from '@nestjs/authentication';
import { Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import { and, eq, lte } from 'drizzle-orm';
import type { DatabaseAdapter } from '../database/database.js';
import { emailTokens } from './email-tokens.table.js';

// Registers itself as the `emailTokens` store of `@nestjs/authentication`,
// whose contract suite checks each method.
@Injectable()
export class DrizzleEmailTokenStore implements EmailTokenStore {
  constructor(
    private readonly txHost: TransactionHost<DatabaseAdapter>,
    storage: AuthenticationStorage,
  ) {
    storage.registerSource({ emailTokens: this });
  }

  async saveEmailToken(record: EmailTokenRecord): Promise<void> {
    // The package's contract: a save drops the tokens expired by then. First,
    // so a failure here leaves no token saved that was never mailed.
    await this.deleteExpired(record.createdAt);
    await this.txHost.tx.insert(emailTokens).values(record);
  }

  async consumeEmailToken(
    id: string,
    purpose: EmailTokenPurpose,
  ): Promise<EmailTokenRecord | undefined> {
    // One statement: of several concurrent calls, the database lets exactly
    // one delete the row, and only that one gets it back.
    const [row] = await this.txHost.tx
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
    await this.txHost.tx
      .delete(emailTokens)
      .where(
        and(eq(emailTokens.userId, userId), eq(emailTokens.purpose, purpose)),
      );
  }

  // A token is expired at the instant it expires.
  async deleteExpired(now: Date): Promise<void> {
    await this.txHost.tx
      .delete(emailTokens)
      .where(lte(emailTokens.expiresAt, now));
  }
}
