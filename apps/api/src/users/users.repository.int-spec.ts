import type { TestingModule } from '@nestjs/testing';
import { TransactionHost } from '@nestjs-cls/transactional';
import {
  createTestDatabaseModule,
  testDatabase,
} from '../../test/database/postgres-database.js';
import type { Database, DatabaseAdapter } from '../database/database.js';
import { EmailAlreadyRegisteredError } from './users.errors.js';
import { type NewUser, UsersRepository } from './users.repository.js';
import { users } from './users.table.js';

const NO_SUCH_ID = '0198c0de-0000-7000-8000-000000000000';

describe('UsersRepository', () => {
  let module: TestingModule;
  let db: Database;
  let repository: UsersRepository;

  const create = (email: string) =>
    repository.create({ email, passwordHash: 'hash' });

  beforeAll(async () => {
    module = await createTestDatabaseModule({ providers: [UsersRepository] });
    db = testDatabase(module);
    repository = module.get(UsersRepository);
  });

  afterAll(async () => {
    await module.close();
  });

  beforeEach(async () => {
    await db.delete(users);
  });

  describe('create', () => {
    it('creates a user with the defaults of the database', async () => {
      const user = await create('ana@example.com');

      expect(user).toEqual({
        id: expect.any(String),
        email: 'ana@example.com',
        name: null,
        passwordHash: 'hash',
        emailVerified: false,
        role: 'user',
        photoKey: null,
        createdAt: expect.any(Date),
        updatedAt: expect.any(Date),
      });
    });

    it('stores the email and the password hash only', async () => {
      const user = await repository.create({
        email: 'ana@example.com',
        passwordHash: 'hash',
        role: 'admin',
      } as NewUser);

      expect(user.role).toBe('user');
    });

    it('creates one user when two sign-ups send the same email at once', async () => {
      const results = await Promise.allSettled([
        create('ana@example.com'),
        create('ana@example.com'),
      ]);

      const rejected = results.filter((result) => result.status === 'rejected');
      expect(rejected).toHaveLength(1);
      expect(rejected[0].reason).toBeInstanceOf(EmailAlreadyRegisteredError);
      await expect(db.select().from(users)).resolves.toHaveLength(1);
    });

    it('lets other database errors through', async () => {
      // The table refuses an email that is not in lower case.
      await expect(create('Ana@example.com')).rejects.toMatchObject({
        cause: { code: '23514' },
      });
    });
  });

  describe('findById and findByEmail', () => {
    it('find the user, or resolve with undefined', async () => {
      const ana = await create('ana@example.com');

      await expect(repository.findById(ana.id)).resolves.toEqual(ana);
      await expect(repository.findByEmail(ana.email)).resolves.toEqual(ana);
      await expect(repository.findById(NO_SUCH_ID)).resolves.toBeUndefined();
      await expect(
        repository.findByEmail('ghost@example.com'),
      ).resolves.toBeUndefined();
    });
  });

  describe('findPage', () => {
    it('walks the users in creation order, a page at a time', async () => {
      // One at a time: the ids must come out in this order.
      const created: string[] = [];
      for (const name of ['ana', 'bia', 'caio']) {
        created.push((await create(`${name}@example.com`)).id);
      }

      const first = await repository.findPage({ limit: 2 });
      const second = await repository.findPage({
        limit: 2,
        cursor: first.nextCursor!,
      });

      expect(first.items.map((user) => user.id)).toEqual(created.slice(0, 2));
      expect(first.nextCursor).toBe(created[1]);
      expect(second.items.map((user) => user.id)).toEqual(created.slice(2));
      expect(second.nextCursor).toBeNull();
    });
  });

  describe('setEmailVerified', () => {
    it('verifies the user while the email is still theirs', async () => {
      const ana = await create('ana@example.com');

      await expect(
        repository.setEmailVerified(ana.id, 'old@example.com'),
      ).resolves.toBe(false);
      await expect(repository.findById(ana.id)).resolves.toEqual(ana);

      await expect(
        repository.setEmailVerified(ana.id, ana.email),
      ).resolves.toBe(true);
      await expect(repository.findById(ana.id)).resolves.toMatchObject({
        emailVerified: true,
      });
    });
  });

  describe('create with a name', () => {
    it('stores the name', async () => {
      const user = await repository.create({
        email: 'ana@example.com',
        passwordHash: 'hash',
        name: 'Ana Souza',
      });

      expect(user.name).toBe('Ana Souza');
    });
  });

  describe('setName', () => {
    it('names that user only, and resolves with them', async () => {
      const ana = await create('ana@example.com');
      const bia = await create('bia@example.com');

      await expect(
        repository.setName(ana.id, 'Ana Souza'),
      ).resolves.toMatchObject({ id: ana.id, name: 'Ana Souza' });
      await expect(repository.findById(bia.id)).resolves.toEqual(bia);
    });

    it('resolves with undefined when there is no such user', async () => {
      await expect(
        repository.setName(NO_SUCH_ID, 'Ana'),
      ).resolves.toBeUndefined();
    });
  });

  describe('setPhotoKey', () => {
    it('writes the key of that user only, and resolves with the previous one', async () => {
      const ana = await create('ana@example.com');
      const bia = await create('bia@example.com');

      const first = await repository.setPhotoKey(ana.id, 'photos/a.webp');
      const second = await repository.setPhotoKey(ana.id, 'photos/b.webp');
      const removed = await repository.setPhotoKey(ana.id, null);

      expect(first).toEqual({
        previousKey: null,
        user: {
          ...ana,
          photoKey: 'photos/a.webp',
          updatedAt: expect.any(Date),
        },
      });
      expect(second?.previousKey).toBe('photos/a.webp');
      expect(removed).toMatchObject({
        previousKey: 'photos/b.webp',
        user: { photoKey: null },
      });
      await expect(repository.findById(bia.id)).resolves.toEqual(bia);
    });

    it('resolves with undefined when there is no such user', async () => {
      await expect(
        repository.setPhotoKey(NO_SUCH_ID, 'photos/a.webp'),
      ).resolves.toBeUndefined();
    });

    it('makes two writes in transactions at once read the key one after the other', async () => {
      const { id } = await create('ana@example.com');
      const txHost =
        module.get<TransactionHost<DatabaseAdapter>>(TransactionHost);
      let commitFirst!: () => void;
      const firstHeld = new Promise<void>((resolve) => (commitFirst = resolve));
      let firstWritten!: () => void;
      const written = new Promise<void>((resolve) => (firstWritten = resolve));

      const first = txHost.withTransaction(async () => {
        const result = await repository.setPhotoKey(id, 'photos/a.webp');
        firstWritten();
        await firstHeld;
        return result;
      });
      await written;
      let secondDone = false;
      const second = txHost
        .withTransaction(() => repository.setPhotoKey(id, 'photos/b.webp'))
        .finally(() => (secondDone = true));
      // The second waits on the row the first holds.
      await new Promise((resolve) => setTimeout(resolve, 100));
      expect(secondDone).toBe(false);
      commitFirst();

      await expect(first).resolves.toMatchObject({ previousKey: null });
      await expect(second).resolves.toMatchObject({
        previousKey: 'photos/a.webp',
        user: { photoKey: 'photos/b.webp' },
      });
    });
  });

  describe('setPasswordHash', () => {
    it('replaces the hash of that user only', async () => {
      const ana = await create('ana@example.com');
      const bia = await create('bia@example.com');

      await repository.setPasswordHash(ana.id, 'new');

      await expect(repository.findById(ana.id)).resolves.toMatchObject({
        passwordHash: 'new',
      });
      await expect(repository.findById(bia.id)).resolves.toEqual(bia);
    });
  });

  describe('replacePasswordHash', () => {
    it('replaces the hash of that user only, while it is the one read', async () => {
      const ana = await create('ana@example.com');
      const bia = await create('bia@example.com');

      await expect(
        repository.replacePasswordHash(ana.id, 'hash', 'new'),
      ).resolves.toBe(true);

      await expect(repository.findById(ana.id)).resolves.toMatchObject({
        passwordHash: 'new',
      });
      await expect(repository.findById(bia.id)).resolves.toEqual(bia);
    });

    it('resolves false and changes nothing once the hash changed', async () => {
      const ana = await create('ana@example.com');

      await expect(
        repository.replacePasswordHash(ana.id, 'stale', 'new'),
      ).resolves.toBe(false);

      await expect(repository.findById(ana.id)).resolves.toEqual(ana);
    });

    it('lets only one of two simultaneous changes from the same hash through', async () => {
      const ana = await create('ana@example.com');

      const results = await Promise.all([
        repository.replacePasswordHash(ana.id, 'hash', 'first'),
        repository.replacePasswordHash(ana.id, 'hash', 'second'),
      ]);

      expect(results.filter(Boolean)).toHaveLength(1);
    });
  });

  describe('setRoleByEmail', () => {
    it('changes the role of that user only', async () => {
      const ana = await create('ana@example.com');
      const bia = await create('bia@example.com');

      await expect(
        repository.setRoleByEmail(ana.email, 'admin'),
      ).resolves.toMatchObject({ id: ana.id, role: 'admin' });
      await expect(repository.findById(bia.id)).resolves.toEqual(bia);
    });

    it('resolves with undefined when no user has the email', async () => {
      await expect(
        repository.setRoleByEmail('ghost@example.com', 'admin'),
      ).resolves.toBeUndefined();
    });
  });

  describe('delete', () => {
    it('deletes that user only, resolving the key of their photo, and undefined once they are gone', async () => {
      const ana = await create('ana@example.com');
      const bia = await create('bia@example.com');
      await repository.setPhotoKey(ana.id, 'photos/ana.webp');

      await expect(repository.delete(ana.id)).resolves.toEqual({
        photoKey: 'photos/ana.webp',
      });

      await expect(repository.findById(ana.id)).resolves.toBeUndefined();
      await expect(repository.findById(bia.id)).resolves.toEqual(bia);
      await expect(repository.delete(ana.id)).resolves.toBeUndefined();
      await expect(repository.delete(NO_SUCH_ID)).resolves.toBeUndefined();
      await expect(repository.delete(bia.id)).resolves.toEqual({
        photoKey: null,
      });
    });
  });
});
