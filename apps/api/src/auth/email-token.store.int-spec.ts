import type { TestingModule } from '@nestjs/testing';
import { authenticationStorageProvider } from '../../test/authentication-storage.js';
import { authenticationStoreContract } from '@nestjs/authentication/testing';
import {
  createTestDatabaseModule,
  testDatabase,
} from '../../test/database/postgres-database.js';
import type { Database } from '../database/database.js';
import { DrizzleEmailTokenStore } from './email-token.store.js';
import { emailTokens } from './email-tokens.table.js';

const HOUR_MS = 60 * 60 * 1000;
const T0 = Date.UTC(2026, 0, 1);
const at = (ms: number) => new Date(T0 + ms);

describe('DrizzleEmailTokenStore', () => {
  let module: TestingModule;
  let db: Database;
  let store: DrizzleEmailTokenStore;

  beforeAll(async () => {
    module = await createTestDatabaseModule({
      providers: [DrizzleEmailTokenStore, authenticationStorageProvider()],
    });
    db = testDatabase(module);
    store = module.get(DrizzleEmailTokenStore);
  });

  afterAll(async () => {
    await module.close();
  });

  beforeEach(async () => {
    await db.delete(emailTokens);
  });

  describe('the contract of @nestjs/authentication', () => {
    const cases = authenticationStoreContract(() => ({ emailTokens: store }), {
      contracts: ['emailTokens'],
      concurrent: true,
    });
    for (const contractCase of cases) {
      it(contractCase.name, () => contractCase.run());
    }
  });

  it('deletes the tokens that expired', async () => {
    const token = (id: string, expiresAt: Date) => ({
      id,
      purpose: 'email-verification' as const,
      userId: 'user',
      email: 'ana@example.com',
      createdAt: at(0),
      expiresAt,
    });
    await store.saveEmailToken(token('expired', at(HOUR_MS - 1)));
    // A token is expired at the instant it expires.
    await store.saveEmailToken(token('expiring', at(HOUR_MS)));
    await store.saveEmailToken(token('live', at(HOUR_MS + 1)));

    await store.deleteExpired(at(HOUR_MS));

    const rows = await db.select().from(emailTokens);
    expect(rows.map((row) => row.id)).toEqual(['live']);
  });
});
