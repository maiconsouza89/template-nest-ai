import { AuthenticationStorage } from '@nestjs/authentication';
import { authenticationStoreContract } from '@nestjs/authentication/testing';
import { Logger } from '@nestjs/common';
import { createTestDatabase } from '../../test/database/postgres-database.js';
import type { Database } from '../database/database.js';
import { DrizzleEmailTokenStore } from './email-token.store.js';
import { emailTokens } from './email-tokens.table.js';

const HOUR_MS = 60 * 60 * 1000;
const T0 = Date.UTC(2026, 0, 1);
const at = (ms: number) => new Date(T0 + ms);
const MAX_PENDING = 3;

describe('DrizzleEmailTokenStore', () => {
  let db: Database;
  let store: DrizzleEmailTokenStore;

  beforeAll(async () => {
    db = await createTestDatabase();
    store = new DrizzleEmailTokenStore(
      db,
      new AuthenticationStorage({ contracts: [], allowInMemoryStorage: true }),
    );
    store.maxPending = MAX_PENDING;
  });

  afterAll(async () => {
    await db.$client.end();
  });

  beforeEach(async () => {
    await db.delete(emailTokens);
  });

  describe('the contract of @nestjs/authentication', () => {
    const cases = authenticationStoreContract(() => ({ emailTokens: store }), {
      contracts: ['emailTokens'],
      maxPending: MAX_PENDING,
      concurrent: true,
    });
    for (const contractCase of cases) {
      it(contractCase.name, () => contractCase.run());
    }
  });

  const token = (id: string, expiresAt: Date, createdAt = at(0)) => ({
    id,
    purpose: 'email-verification' as const,
    userId: 'user',
    email: 'ana@example.com',
    createdAt,
    expiresAt,
  });
  const ids = async () =>
    (await db.select().from(emailTokens)).map((row) => row.id).sort();

  it('caps each purpose on its own', async () => {
    for (let index = 0; index < MAX_PENDING; index += 1) {
      await store.saveEmailToken(token(`verify-${index}`, at(HOUR_MS + index)));
    }

    await store.saveEmailToken({
      ...token('reset', at(1)),
      purpose: 'password-reset',
    });

    await expect(ids()).resolves.toEqual([
      'reset',
      'verify-0',
      'verify-1',
      'verify-2',
    ]);
  });

  it('drops the expired tokens of the purpose it saves', async () => {
    await store.saveEmailToken(token('expired', at(HOUR_MS)));
    await store.saveEmailToken({
      ...token('expired-reset', at(HOUR_MS)),
      purpose: 'password-reset',
    });
    await store.saveEmailToken(token('live', at(3 * HOUR_MS)));

    await store.saveEmailToken(token('new', at(4 * HOUR_MS), at(HOUR_MS)));

    // The reset token goes with the next reset token saved.
    await expect(ids()).resolves.toEqual(['expired-reset', 'live', 'new']);
  });

  it('keeps a token saved again at the cap, however early it expires', async () => {
    for (let index = 0; index < MAX_PENDING; index += 1) {
      await store.saveEmailToken(token(`verify-${index}`, at(HOUR_MS + index)));
    }

    // What the package does with a link whose use failed half way.
    await store.saveEmailToken(token('given-back', at(1)));

    await expect(ids()).resolves.toEqual([
      'given-back',
      'verify-1',
      'verify-2',
    ]);
  });

  it('counts the tokens of a user and a purpose that have not expired', async () => {
    await store.saveEmailToken(token('live', at(2 * HOUR_MS)));
    await store.saveEmailToken(token('expiring', at(HOUR_MS)));
    await store.saveEmailToken({
      ...token('other-purpose', at(2 * HOUR_MS)),
      purpose: 'password-reset',
    });
    await store.saveEmailToken({
      ...token('other-user', at(2 * HOUR_MS)),
      userId: 'someone else',
    });
    const count = (now: Date) =>
      store.countPendingEmailTokens('user', 'email-verification', now);

    await expect(count(at(0))).resolves.toBe(2);
    // A token is expired at the instant it expires.
    await expect(count(at(HOUR_MS))).resolves.toBe(1);
    await expect(count(at(2 * HOUR_MS))).resolves.toBe(0);
  });

  it('saves the token even when the old ones cannot be deleted', async () => {
    const warn = vi.spyOn(Logger.prototype, 'warn').mockReturnValue();
    const failing = vi.spyOn(db, 'delete').mockImplementation(() => {
      throw new Error('connection lost');
    });

    await store.saveEmailToken(token('kept', at(HOUR_MS)));

    failing.mockRestore();
    expect(warn).toHaveBeenCalledTimes(1);
    warn.mockRestore();
    await expect(ids()).resolves.toEqual(['kept']);
  });
});
