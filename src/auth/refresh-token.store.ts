import {
  AuthenticationStorage,
  type RefreshTokenRecord,
  type RefreshTokenStore,
} from '@nestjs/authentication';
import { Injectable, Logger } from '@nestjs/common';
import { InjectDrizzle } from '@nestjs/drizzle';
import { and, asc, eq, inArray, isNull, lte, max, type SQL } from 'drizzle-orm';
import type { Database } from '../database/database.js';
import {
  refreshTokens,
  revokedRefreshTokenFamilies,
} from './refresh-tokens.table.js';

// How many expired rows of each table one save deletes at most.
const SWEEP_BATCH = 100;

/**
 * Keeps the refresh tokens of `TokenService` in PostgreSQL, so they survive a
 * restart and every instance sees the same ones. It registers itself as the
 * `refreshTokens` source of `@nestjs/authentication`; nothing else calls it.
 * The package's contract suite checks the rules of each method.
 */
@Injectable()
export class DrizzleRefreshTokenStore implements RefreshTokenStore {
  private readonly logger = new Logger(DrizzleRefreshTokenStore.name);

  constructor(
    @InjectDrizzle() private readonly db: Database,
    storage: AuthenticationStorage,
  ) {
    storage.registerSource({ refreshTokens: this });
  }

  async getRefreshToken(id: string): Promise<RefreshTokenRecord | undefined> {
    const [row] = await this.db
      .select()
      .from(refreshTokens)
      .where(eq(refreshTokens.id, id));
    if (!row) return undefined;
    const { usedAt, claims, ...record } = row;
    // The contract wants optional fields absent, never `null`.
    return { ...record, ...(usedAt && { usedAt }), ...(claims && { claims }) };
  }

  async saveRefreshToken(record: RefreshTokenRecord): Promise<void> {
    // The record has the shape of the table.
    await this.db.insert(refreshTokens).values(record);
    // Housekeeping: the token is saved, so a failure here must not fail the
    // sign-in. The next save tries again.
    await this.deleteExpired(record.createdAt).catch((error: unknown) => {
      this.logger.warn('Could not delete expired refresh tokens', error);
    });
  }

  async markRefreshTokenUsed(id: string, at: Date): Promise<boolean> {
    // One conditional write: of several concurrent calls, the database lets
    // exactly one find the token unused.
    const marked = await this.db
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
    const [revoked] = await this.db
      .select({ familyId: revokedRefreshTokenFamilies.familyId })
      .from(revokedRefreshTokenFamilies)
      .where(eq(revokedRefreshTokenFamilies.familyId, familyId));
    return revoked !== undefined;
  }

  async revokeUserRefreshTokens(userId: string): Promise<void> {
    await this.revokeFamilies(eq(refreshTokens.userId, userId));
  }

  /**
   * Revokes the families of the matching tokens, in one statement. Each
   * revocation lasts as long as its family: one whose tokens were all deleted
   * has expired, and needs none.
   */
  private async revokeFamilies(tokens: SQL): Promise<void> {
    await this.db
      .insert(revokedRefreshTokenFamilies)
      .select(
        this.db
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

  /**
   * Drops families past their absolute expiry, and their revocations, so the
   * tables stay bounded. A batch per save: sign-ins outnumber expiries, and no
   * request pays for a backlog. Rows are locked in one order and the ones
   * another save is already deleting are skipped, so concurrent saves neither
   * wait for each other nor deadlock.
   */
  private async deleteExpired(now: Date): Promise<void> {
    await Promise.all([
      this.db
        .delete(refreshTokens)
        .where(
          inArray(
            refreshTokens.id,
            this.db
              .select({ id: refreshTokens.id })
              .from(refreshTokens)
              .where(lte(refreshTokens.familyExpiresAt, now))
              .orderBy(asc(refreshTokens.id))
              .limit(SWEEP_BATCH)
              .for('update', { skipLocked: true }),
          ),
        ),
      this.db
        .delete(revokedRefreshTokenFamilies)
        .where(
          inArray(
            revokedRefreshTokenFamilies.familyId,
            this.db
              .select({ familyId: revokedRefreshTokenFamilies.familyId })
              .from(revokedRefreshTokenFamilies)
              .where(lte(revokedRefreshTokenFamilies.expiresAt, now))
              .orderBy(asc(revokedRefreshTokenFamilies.familyId))
              .limit(SWEEP_BATCH)
              .for('update', { skipLocked: true }),
          ),
        ),
    ]);
  }
}
