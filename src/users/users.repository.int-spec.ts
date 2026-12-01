import { eq, sql } from 'drizzle-orm';
import { createTestDatabase } from '../../test/database/test-database.js';
import type { Database } from '../database/database.js';
import { EmailAlreadyRegisteredError } from './users.errors.js';
import { DrizzleUsersRepository, type NewUser } from './users.repository.js';
import { users } from './users.table.js';

const UUID_V7 =
  /^[0-9a-f]{8}-[0-9a-f]{4}-7[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;

describe('DrizzleUsersRepository', () => {
  let db: Database;
  let repository: DrizzleUsersRepository;

  beforeAll(async () => {
    db = await createTestDatabase();
    repository = new DrizzleUsersRepository(db);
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
      await expect(
        repository.findById('0198c0de-0000-7000-8000-000000000000'),
      ).resolves.toBeUndefined();
      await expect(
        repository.findByEmail('ghost@example.com'),
      ).resolves.toBeUndefined();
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
});
