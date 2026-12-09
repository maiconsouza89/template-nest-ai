import type { TestingModule } from '@nestjs/testing';
import { authenticationStoreContract } from '@nestjs/authentication/testing';
import { authenticationStorageProvider } from '../../test/authentication-storage.js';
import {
  createTestDatabaseModule,
  testDatabase,
} from '../../test/database/postgres-database.js';
import type { Database } from '../database/database.js';
import { DrizzleSessionStore } from './session.store.js';
import { sessions } from './sessions.table.js';

const DAY_MS = 24 * 60 * 60 * 1000;
const T0 = Date.UTC(2026, 0, 1);
const at = (ms: number) => new Date(T0 + ms);

describe('DrizzleSessionStore', () => {
  let module: TestingModule;
  let db: Database;
  let store: DrizzleSessionStore;

  beforeAll(async () => {
    module = await createTestDatabaseModule({
      providers: [DrizzleSessionStore, authenticationStorageProvider()],
    });
    db = testDatabase(module);
    store = module.get(DrizzleSessionStore);
  });

  afterAll(async () => {
    await module.close();
  });

  beforeEach(async () => {
    await db.delete(sessions);
  });

  describe('the contract of @nestjs/authentication', () => {
    const cases = authenticationStoreContract(() => ({ sessions: store }), {
      contracts: ['sessions'],
      concurrent: true,
    });
    for (const contractCase of cases) {
      it(contractCase.name, () => contractCase.run());
    }
  });

  it('deletes the sessions past their absolute expiry', async () => {
    const session = (id: string, expiresAt: Date) => ({
      id,
      userId: 'user',
      createdAt: at(0),
      expiresAt,
      lastActiveAt: at(0),
    });
    await store.createSession(session('expired', at(DAY_MS)));
    await store.createSession(session('live', at(3 * DAY_MS)));

    await store.deleteExpired(at(DAY_MS));

    await expect(store.getSession('expired')).resolves.toBeUndefined();
    await expect(store.getSession('live')).resolves.toBeDefined();
  });
});
