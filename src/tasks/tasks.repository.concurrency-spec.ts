import { createPostgresDatabase } from '../../test/database/postgres-database.js';
import type { Database } from '../database/database.js';
import { users } from '../users/users.table.js';
import { TaskTitleTakenError } from './tasks.errors.js';
import { DrizzleTasksRepository } from './tasks.repository.js';
import { tasks } from './tasks.table.js';

describe('DrizzleTasksRepository (concurrency)', () => {
  let db: Database;
  let repository: DrizzleTasksRepository;
  let ownerId: string;

  beforeAll(async () => {
    db = await createPostgresDatabase();
    repository = new DrizzleTasksRepository(db);
    [{ id: ownerId }] = await db
      .insert(users)
      .values({ email: 'ana@example.com', passwordHash: 'hash' })
      .returning({ id: users.id });
  });

  afterAll(async () => {
    await db.$client.end();
  });

  it('creates one task when two requests send the same title at once', async () => {
    const create = () =>
      repository.create(ownerId, { title: 'Write the report' });

    const results = await Promise.allSettled([create(), create()]);

    const rejected = results.filter((result) => result.status === 'rejected');
    expect(rejected).toHaveLength(1);
    expect(rejected[0].reason).toBeInstanceOf(TaskTitleTakenError);
    await expect(db.select().from(tasks)).resolves.toHaveLength(1);
  });
});
