import {
  AuthenticationStorage,
  type RefreshTokenRecord,
  type RefreshTokenStore,
} from '@nestjs/authentication';
import { Injectable } from '@nestjs/common';
import { TransactionHost } from '@nestjs-cls/transactional';
import { and, eq, isNull, lte, max, type SQL } from 'drizzle-orm';
import type { DatabaseAdapter } from '../database/database.js';
import {
  refreshTokens,
  revokedRefreshTokenFamilies,
} from './refresh-tokens.table.js';

// Registers itself as the `refreshTokens` store of `@nestjs/authentication`,
// whose contract suite checks each method.
@Injectable()
export class DrizzleRefreshTokenStore implements RefreshTokenStore {
  constructor(
    private readonly txHost: TransactionHost<DatabaseAdapter>,
    storage: AuthenticationStorage,
  ) {
    storage.registerSource({ refreshTokens: this });
  }

  async getRefreshToken(id: string): Promise<RefreshTokenRecord | undefined> {
    const [row] = await this.txHost.tx
      .select()
      .from(refreshTokens)
      .where(eq(refreshTokens.id, id));
    if (!row) return undefined;
    const { usedAt, claims, ...record } = row;
    // The contract wants optional fields absent, never `null`.
    return { ...record, ...(usedAt && { usedAt }), ...(claims && { claims }) };
  }

  async saveRefreshToken(record: RefreshTokenRecord): Promise<void> {
    await this.txHost.tx.insert(refreshTokens).values(record);
  }

  async markRefreshTokenUsed(id: string, at: Date): Promise<boolean> {
    // One conditional write: of several concurrent calls, the database lets
    // exactly one find the token unused.
    const marked = await this.txHost.tx
      .update(refreshTokens)
      .set({ usedAt: at })
      .where(and(eq(refreshTokens.id, id), isNull(refreshTokens.usedAt)))
      .returning({ id: refreshTokens.id });
    return marked.length === 1;
  }

  async revokeRefreshTokenFamily(familyId: string): Promise<void> {
    await this.revokeFamilies(eq(refreshTokens.familyId, familyId));
  }

  async isRefreshTokenFamilyRevoked(familyId: string): Promise<boolean> {
    const [revoked] = await this.txHost.tx
      .select({ familyId: revokedRefreshTokenFamilies.familyId })
      .from(revokedRefreshTokenFamilies)
      .where(eq(revokedRefreshTokenFamilies.familyId, familyId));
    return revoked !== undefined;
  }

  async revokeUserRefreshTokens(userId: string): Promise<void> {
    await this.revokeFamilies(eq(refreshTokens.userId, userId));
  }

  // Each revocation lasts as long as its family: one whose tokens were all
  // deleted has expired, and needs none.
  private async revokeFamilies(tokens: SQL): Promise<void> {
    await this.txHost.tx
      .insert(revokedRefreshTokenFamilies)
      .select(
        this.txHost.tx
          .select({
            familyId: refreshTokens.familyId,
            expiresAt: max(refreshTokens.familyExpiresAt).as('expires_at'),
          })
          .from(refreshTokens)
          .where(tokens)
          .groupBy(refreshTokens.familyId),
      )
      .onConflictDoNothing();
  }

  // Families past their absolute expiry, and their revocations.
  async deleteExpired(now: Date): Promise<void> {
    // One at a time: inside a transaction both run on one connection.
    await this.txHost.tx
      .delete(refreshTokens)
      .where(lte(refreshTokens.familyExpiresAt, now));
    await this.txHost.tx
      .delete(revokedRefreshTokenFamilies)
      .where(lte(revokedRefreshTokenFamilies.expiresAt, now));
  }
}
