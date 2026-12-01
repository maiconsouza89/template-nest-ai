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
});
