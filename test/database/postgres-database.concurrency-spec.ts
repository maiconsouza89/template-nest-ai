import { sql } from 'drizzle-orm';
import type { Database } from '../../src/database/database.js';
import { createPostgresDatabase } from './postgres-database.js';

describe('createPostgresDatabase', () => {
  let db: Database;

  beforeAll(async () => {
    db = await createPostgresDatabase();
  });

  afterAll(async () => {
    await db.$client.end();
  });

  it('runs the PostgreSQL version of production', async () => {
    const { rows } = await db.execute<{ version: string }>(
      sql`SELECT current_setting('server_version') AS version`,
    );
    expect(rows[0].version).toMatch(/^19\./);
  });

  it('runs two transactions at the same time', async () => {
    await db.execute(sql`CREATE TABLE counters (id int PRIMARY KEY, n int)`);
    await db.execute(sql`INSERT INTO counters VALUES (1, 0)`);

    // Both transactions are open before either writes: the second one waits
    // for the row lock of the first, then adds to what it committed.
    let open = 0;
    let signalBothOpen = () => {};
    const bothOpen = new Promise<void>((resolve) => {
      signalBothOpen = resolve;
    });
    const increment = () =>
      db.transaction(async (tx) => {
        await tx.execute(sql`SELECT 1`);
        if (++open === 2) signalBothOpen();
        await bothOpen;
        await tx.execute(sql`UPDATE counters SET n = n + 1 WHERE id = 1`);
      });
    await Promise.all([increment(), increment()]);

    const { rows } = await db.execute<{ n: number }>(
      sql`SELECT n FROM counters`,
    );
    expect(rows).toEqual([{ n: 2 }]);
  });
});
