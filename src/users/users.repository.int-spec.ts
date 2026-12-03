import { eq, sql } from 'drizzle-orm';
import { createTestDatabase } from '../../test/database/postgres-database.js';
import type { Database } from '../database/database.js';
import { EmailAlreadyRegisteredError } from './users.errors.js';
import { DrizzleUsersRepository, type NewUser } from './users.repository.js';
import { users } from './users.table.js';

const UUID_V7 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

const NO_SUCH_ID = '0198c0de-0000-7000-8000-000000000000';

describe('DrizzleUsersRepository', () => {
  let db: Database;
  let repository: DrizzleUsersRepository;

  beforeAll(async () => {
    db = await createTestDatabase();
    repository = new DrizzleUsersRepository(db);
  });

  afterAll(async () => {
    await db.$client.end();
  });

  beforeEach(async () => {
    await db.delete(users);
  });

  describe('create', () => {
    it('creates a user with the defaults of the database', async () => {
      const user = await repository.create({
        email: 'ana@example.com',
        passwordHash: 'hash',
      });

      expect(user).toEqual({
        id: expect.stringMatching(UUID_V7),
        email: 'ana@example.com',
        passwordHash: 'hash',
        emailVerified: false,
        role: 'user',
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date),
      });
      await expect(db.select().from(users)).resolves.toEqual([user]);
    });

    it('rejects a taken email with a domain error, not the driver error', async () => {
      await repository.create({ email: 'ana@example.com', passwordHash: 'a' });

      const duplicate = repository.create({
        email: 'ana@example.com',
        passwordHash: 'b',
      });

      await expect(duplicate).rejects.toThrow(EmailAlreadyRegisteredError);
      await expect(db.select().from(users)).resolves.toHaveLength(1);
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

    it('stores the email and the password hash only', async () => {
      const user = await repository.create({
        email: 'ana@example.com',
        passwordHash: 'hash',
        role: 'admin',
        emailVerified: true,
      } as NewUser);

      expect(user).toMatchObject({ role: 'user', emailVerified: false });
    });

    it('lets other database errors through', async () => {
      await expect(
        repository.create({
          email: 'ana@example.com',
          passwordHash: null as unknown as string,
        }),
      ).rejects.toMatchObject({ cause: { code: '23502' } });
    });
  });

  describe('findById and findByEmail', () => {
    it('find the user, or resolve with undefined', async () => {
      const ana = await repository.create({
        email: 'ana@example.com',
        passwordHash: 'hash',
      });

      await expect(repository.findById(ana.id)).resolves.toEqual(ana);
      await expect(repository.findByEmail(ana.email)).resolves.toEqual(ana);
      await expect(repository.findById(NO_SUCH_ID)).resolves.toBeUndefined();
      await expect(
        repository.findByEmail('ghost@example.com'),
      ).resolves.toBeUndefined();
    });
  });

  describe('findPage', () => {
    // One at a time: the ids must come out in this order.
    const createUsers = async (count: number): Promise<string[]> => {
      const created: string[] = [];
      for (let index = 0; index < count; index += 1) {
        const { id } = await repository.create({
          email: `user${index}@example.com`,
          passwordHash: 'hash',
        });
        created.push(id);
      }
      return created;
    };
    const ids = (items: { id: string }[]) => items.map((item) => item.id);

    it('walks the users in creation order, a page at a time', async () => {
      const created = await createUsers(5);

      const first = await repository.findPage({ limit: 2 });
      const second = await repository.findPage({
        limit: 2,
        cursor: first.nextCursor!,
      });
      const third = await repository.findPage({
        limit: 2,
        cursor: second.nextCursor!,
      });

      expect(ids(first.items)).toEqual(created.slice(0, 2));
      expect(first.nextCursor).toBe(created[1]);
      expect(ids(second.items)).toEqual(created.slice(2, 4));
      expect(ids(third.items)).toEqual(created.slice(4));
      expect(third.nextCursor).toBeNull();
    });

    it('has no next cursor when the last page is full', async () => {
      const created = await createUsers(2);

      await expect(repository.findPage({ limit: 2 })).resolves.toMatchObject({
        items: [{ id: created[0] }, { id: created[1] }],
        nextCursor: null,
      });
    });

    it('puts a user created after a page in the pages that follow', async () => {
      const [first, second] = await createUsers(2);
      const page = await repository.findPage({ limit: 1 });
      const late = await repository.create({
        email: 'late@example.com',
        passwordHash: 'hash',
      });

      const rest = await repository.findPage({
        limit: 10,
        cursor: page.nextCursor!,
      });

      expect(ids(page.items)).toEqual([first]);
      expect(ids(rest.items)).toEqual([second, late.id]);
    });

    it('resolves with an empty page when there are no users', async () => {
      await expect(repository.findPage({ limit: 20 })).resolves.toEqual({
        items: [],
        nextCursor: null,
      });
    });
  });

  describe('setEmailVerified', () => {
    it('verifies that user only, while the email is still theirs', async () => {
      const ana = await repository.create({
        email: 'ana@example.com',
        passwordHash: 'hash',
      });
      const bia = await repository.create({
        email: 'bia@example.com',
        passwordHash: 'hash',
      });

      await expect(
        repository.setEmailVerified(ana.id, 'old@example.com'),
      ).resolves.toBe(false);
      await expect(
        repository.setEmailVerified(bia.id, ana.email),
      ).resolves.toBe(false);
      await expect(repository.findById(ana.id)).resolves.toMatchObject({
        emailVerified: false,
      });

      await expect(
        repository.setEmailVerified(ana.id, ana.email),
      ).resolves.toBe(true);
      await expect(repository.findById(ana.id)).resolves.toMatchObject({
        emailVerified: true,
      });
      await expect(repository.findById(bia.id)).resolves.toEqual(bia);
    });

    it('resolves false for a user that does not exist', async () => {
      await expect(
        repository.setEmailVerified(NO_SUCH_ID, 'ana@example.com'),
      ).resolves.toBe(false);
    });
  });

  describe('setPasswordHash', () => {
    it('replaces the hash of that user only', async () => {
      const ana = await repository.create({
        email: 'ana@example.com',
        passwordHash: 'old',
      });
      const bia = await repository.create({
        email: 'bia@example.com',
        passwordHash: 'old',
      });

      await repository.setPasswordHash(ana.id, 'new');

      await expect(repository.findById(ana.id)).resolves.toMatchObject({
        passwordHash: 'new',
      });
      await expect(repository.findById(bia.id)).resolves.toEqual(bia);
    });
  });

  describe('replacePasswordHash', () => {
    it('replaces the hash while it is still the one read', async () => {
      const ana = await repository.create({
        email: 'ana@example.com',
        passwordHash: 'old',
      });

      await expect(
        repository.replacePasswordHash(ana.id, 'old', 'new'),
      ).resolves.toBe(true);
      await expect(repository.findById(ana.id)).resolves.toMatchObject({
        passwordHash: 'new',
      });
    });

    it('leaves a hash that changed since it was read', async () => {
      const ana = await repository.create({
        email: 'ana@example.com',
        passwordHash: 'old',
      });
      await repository.setPasswordHash(ana.id, 'reset');

      await expect(
        repository.replacePasswordHash(ana.id, 'old', 'new'),
      ).resolves.toBe(false);
      await expect(repository.findById(ana.id)).resolves.toMatchObject({
        passwordHash: 'reset',
      });
    });

    it('resolves false for an id with no user', async () => {
      await expect(
        repository.replacePasswordHash(NO_SUCH_ID, 'old', 'new'),
      ).resolves.toBe(false);
    });

    // A login upgrading the hash it checked while a password reset writes the
    // row: the replacement waits for the reset's lock, then leaves it in place.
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
  });

  describe('setRoleByEmail', () => {
    it('changes the role of that user only and touches updatedAt', async () => {
      const ana = await repository.create({
        email: 'ana@example.com',
        passwordHash: 'hash',
      });
      const bia = await repository.create({
        email: 'bia@example.com',
        passwordHash: 'hash',
      });
      // As if created earlier: now() does not advance fast enough to compare.
      await db
        .update(users)
        .set({ updatedAt: sql`now() - interval '1 hour'` })
        .where(eq(users.id, ana.id));

      const updated = await repository.setRoleByEmail(ana.email, 'admin');

      expect(updated).toMatchObject({ id: ana.id, role: 'admin' });
      expect(updated!.updatedAt.getTime()).toBeGreaterThanOrEqual(
        ana.updatedAt.getTime(),
      );
      await expect(
        db.select().from(users).where(eq(users.id, bia.id)),
      ).resolves.toEqual([bia]);
    });

    it('resolves with undefined when no user has the email', async () => {
      await expect(
        repository.setRoleByEmail('ghost@example.com', 'admin'),
      ).resolves.toBeUndefined();
    });
  });

  it('refuses an email that is not in lower case', async () => {
    await expect(
      repository.create({ email: 'Ana@example.com', passwordHash: 'hash' }),
    ).rejects.toMatchObject({ cause: { code: '23514' } });
  });

  it('refuses a role the application does not know', async () => {
    await expect(
      db.execute(
        sql`INSERT INTO users (email, password_hash, role) VALUES ('x@example.com', 'hash', 'root')`,
      ),
    ).rejects.toMatchObject({ cause: { code: '23514' } });
  });

  /**
   * Resolves once a query waits for a row lock. Rejects as soon as `write`
   * settles first: it was the query that should have been waiting.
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
