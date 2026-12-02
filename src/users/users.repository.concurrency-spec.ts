import { eq, sql } from 'drizzle-orm';
import { createPostgresDatabase } from '../../test/database/postgres-database.js';
import type { Database } from '../database/database.js';
import { EmailAlreadyRegisteredError } from './users.errors.js';
import { DrizzleUsersRepository } from './users.repository.js';
import { users } from './users.table.js';

describe('DrizzleUsersRepository (concurrency)', () => {
  let db: Database;
  let repository: DrizzleUsersRepository;

  beforeAll(async () => {
    db = await createPostgresDatabase();
    repository = new DrizzleUsersRepository(db);
  });

  afterAll(async () => {
    await db.$client.end();
  });

  it('creates one user when two sign-ups send the same email at once', async () => {
    const signUp = () =>
      repository.create({ email: 'ana@example.com', passwordHash: 'hash' });

    const results = await Promise.allSettled([signUp(), signUp()]);

    const rejected = results.filter((result) => result.status === 'rejected');
    expect(rejected).toHaveLength(1);
    expect(rejected[0].reason).toBeInstanceOf(EmailAlreadyRegisteredError);
    await expect(db.select().from(users)).resolves.toHaveLength(1);
  });

  // A login upgrading the hash it checked while a password reset writes the
  // row: the replacement waits for the reset's lock, then finds the hash
  // changed and leaves the reset's password in place.
  it('keeps a password set while the replacement of the old hash waited', async () => {
    const bia = await repository.create({
      email: 'bia@example.com',
      passwordHash: 'old',
    });

    let replaced: Promise<boolean> | undefined;
    await db.transaction(async (tx) => {
      await tx
        .update(users)
        .set({ passwordHash: 'reset' })
        .where(eq(users.id, bia.id));
      replaced = repository.replacePasswordHash(bia.id, 'old', 'rehash');
      await untilWaitingForALock(replaced);
    });

    await expect(replaced).resolves.toBe(false);
    await expect(repository.findById(bia.id)).resolves.toMatchObject({
      passwordHash: 'reset',
    });
  });

  /**
   * Resolves once a query waits for a row lock. Rejects as soon as `write`
   * settles first, with its own error if it failed: it was the query that
   * should have been waiting.
   */
  async function untilWaitingForALock(write: Promise<unknown>): Promise<void> {
    let waiting = false;
    let settled = false;
    const settledFirst = write.then(
      () => {
        settled = true;
        if (!waiting) throw new Error('expected the write to wait for a lock');
      },
      (error: unknown) => {
        settled = true;
        if (!waiting) throw error;
      },
    );
    const lockWait = async () => {
      while (!settled) {
        const { rows } = await db.execute<{ waiting: number }>(
          sql`SELECT count(*)::int AS waiting FROM pg_stat_activity
              WHERE datname = current_database() AND wait_event_type = 'Lock'`,
        );
        if (rows[0].waiting > 0) {
          waiting = true;
          return;
        }
        await new Promise((resolve) => setTimeout(resolve, 10));
      }
    };
    await Promise.race([lockWait(), settledFirst]);
  }
});
