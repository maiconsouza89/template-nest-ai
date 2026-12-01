import { AuthenticationStorage } from '@nestjs/authentication';
import { authenticationStoreContract } from '@nestjs/authentication/testing';
import { createPostgresDatabase } from '../../test/database/postgres-database.js';
import type { Database } from '../database/database.js';
import { DrizzleEmailTokenStore } from './email-token.store.js';

describe('DrizzleEmailTokenStore (concurrency)', () => {
  let db: Database;
  let store: DrizzleEmailTokenStore;

  beforeAll(async () => {
    db = await createPostgresDatabase();
    store = new DrizzleEmailTokenStore(
      db,
      new AuthenticationStorage({ contracts: [], allowInMemoryStorage: true }),
    );
  });

  afterAll(async () => {
    await db.$client.end();
  });

  // With `concurrent`, the suite adds the race: parallel uses of one token,
  // of which exactly one may get it.
  const cases = authenticationStoreContract(() => ({ emailTokens: store }), {
    contracts: ['emailTokens'],
    concurrent: true,
  });
  for (const contractCase of cases) {
    it(contractCase.name, () => contractCase.run());
  }
});
