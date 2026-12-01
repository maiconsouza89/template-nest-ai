import { AuthenticationStorage } from '@nestjs/authentication';
import { authenticationStoreContract } from '@nestjs/authentication/testing';
import { createPostgresDatabase } from '../../test/database/postgres-database.js';
import type { Database } from '../database/database.js';
import { DrizzleRefreshTokenStore } from './refresh-token.store.js';

describe('DrizzleRefreshTokenStore (concurrency)', () => {
  let db: Database;
  let store: DrizzleRefreshTokenStore;

  beforeAll(async () => {
    db = await createPostgresDatabase();
    store = new DrizzleRefreshTokenStore(
      db,
      new AuthenticationStorage({ contracts: [], allowInMemoryStorage: true }),
    );
  });

  afterAll(async () => {
    await db.$client.end();
  });

  // With `concurrent`, the suite adds the races: parallel uses of one token,
  // and parallel refreshes of one token, which must revoke the whole family.
  const cases = authenticationStoreContract(() => ({ refreshTokens: store }), {
    contracts: ['refreshTokens'],
    concurrent: true,
  });
  for (const contractCase of cases) {
    it(contractCase.name, () => contractCase.run());
  }
});
