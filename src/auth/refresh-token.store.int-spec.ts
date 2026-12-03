import type { TestingModule } from '@nestjs/testing';
import { authenticationStoreContract } from '@nestjs/authentication/testing';
import { authenticationStorageProvider } from '../../test/authentication-storage.js';
import {
  createTestDatabaseModule,
  testDatabase,
} from '../../test/database/postgres-database.js';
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
  let module: TestingModule;
  let db: Database;
  let store: DrizzleRefreshTokenStore;

  beforeAll(async () => {
    module = await createTestDatabaseModule({
      providers: [DrizzleRefreshTokenStore, authenticationStorageProvider()],
    });
    db = testDatabase(module);
    store = module.get(DrizzleRefreshTokenStore);
  });

  afterAll(async () => {
    await module.close();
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

  it('deletes the families past their absolute expiry, and their revocations', async () => {
    const token = (id: string, familyId: string, familyExpiresAt: Date) => ({
      id,
      familyId,
      userId: 'user',
      createdAt: at(0),
      expiresAt: familyExpiresAt,
      familyExpiresAt,
    });
    await store.saveRefreshToken(token('expired', 'old', at(DAY_MS)));
    await store.saveRefreshToken(token('live', 'current', at(3 * DAY_MS)));
    await store.revokeRefreshTokenFamily('old');
    await store.revokeRefreshTokenFamily('current');

    await store.deleteExpired(at(DAY_MS));

    await expect(store.getRefreshToken('expired')).resolves.toBeUndefined();
    await expect(store.getRefreshToken('live')).resolves.toBeDefined();
    await expect(
      db.select().from(revokedRefreshTokenFamilies),
    ).resolves.toEqual([{ familyId: 'current', expiresAt: at(3 * DAY_MS) }]);
  });
});
