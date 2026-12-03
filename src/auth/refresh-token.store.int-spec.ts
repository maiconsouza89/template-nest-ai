import { authenticationStoreContract } from '@nestjs/authentication/testing';
import { AuthenticationStorage } from '@nestjs/authentication';
import { Logger } from '@nestjs/common';
import { createTestDatabase } from '../../test/database/postgres-database.js';
import type { Database } from '../database/database.js';
import { DrizzleRefreshTokenStore } from './refresh-token.store.js';
import {
  refreshTokens,
  revokedRefreshTokenFamilies,
} from './refresh-tokens.table.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const T0 = Date.UTC(2026, 0, 1);
const at = (ms: number) => new Date(T0 + ms);

describe('DrizzleRefreshTokenStore', () => {
  let db: Database;
  let store: DrizzleRefreshTokenStore;

  beforeAll(async () => {
    db = await createTestDatabase();
    store = new DrizzleRefreshTokenStore(
      db,
      new AuthenticationStorage({ contracts: [], allowInMemoryStorage: true }),
    );
  });

  afterAll(async () => {
    await db.$client.end();
  });

  beforeEach(async () => {
    await db.delete(refreshTokens);
    await db.delete(revokedRefreshTokenFamilies);
  });

  describe('the contract of @nestjs/authentication', () => {
    const cases = authenticationStoreContract(
      () => ({ refreshTokens: store }),
      { contracts: ['refreshTokens'], concurrent: true },
    );
    for (const contractCase of cases) {
      it(contractCase.name, () => contractCase.run());
    }
  });

  it('revokes nothing for a family that has no token left', async () => {
    await store.revokeRefreshTokenFamily('expired-and-deleted');

    await expect(
      db.select().from(revokedRefreshTokenFamilies),
    ).resolves.toEqual([]);
  });

  describe('saveRefreshToken', () => {
    const token = (id: string, familyId: string, familyExpiresAt: Date) => ({
      id,
      familyId,
      userId: 'user',
      createdAt: at(0),
      expiresAt: familyExpiresAt,
      familyExpiresAt,
    });

    it('drops the families past their absolute expiry, and their revocations', async () => {
      await store.saveRefreshToken(token('expired', 'old', at(DAY_MS)));
      await store.saveRefreshToken(token('live', 'current', at(3 * DAY_MS)));
      await store.revokeRefreshTokenFamily('old');
      await store.revokeRefreshTokenFamily('current');

      await store.saveRefreshToken({
        ...token('new', 'current', at(3 * DAY_MS)),
        createdAt: at(DAY_MS),
      });

      await expect(store.getRefreshToken('expired')).resolves.toBeUndefined();
      await expect(store.getRefreshToken('live')).resolves.toBeDefined();
      await expect(
        db.select().from(revokedRefreshTokenFamilies),
      ).resolves.toEqual([{ familyId: 'current', expiresAt: at(3 * DAY_MS) }]);
    });

    it('saves the token even when the expired ones cannot be deleted', async () => {
      const warn = vi.spyOn(Logger.prototype, 'warn').mockReturnValue();
      const failing = vi.spyOn(db, 'delete').mockImplementation(() => {
        throw new Error('connection lost');
      });

      await store.saveRefreshToken(token('kept', 'family', at(DAY_MS)));

      failing.mockRestore();
      expect(warn).toHaveBeenCalledTimes(1);
      warn.mockRestore();
      await expect(store.getRefreshToken('kept')).resolves.toBeDefined();
    });
  });
});
