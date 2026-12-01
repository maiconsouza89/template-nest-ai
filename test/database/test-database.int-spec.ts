import { sql } from 'drizzle-orm';
import type { Database } from '../../src/database/database.js';
import { createTestDatabase } from './test-database.js';

describe('createTestDatabase', () => {
  let db: Database;

  beforeAll(async () => {
    db = await createTestDatabase();
  });

  it('runs the PostgreSQL version of production', async () => {
    const { rows } = await db.execute<{ version: string }>(
      sql`SELECT current_setting('server_version') AS version`,
    );
    expect(rows[0].version).toMatch(/^19\./);
  });

  it('reports a constraint violation with the code of PostgreSQL', async () => {
    await db.execute(sql`CREATE TABLE notes (id int PRIMARY KEY)`);
    await db.execute(sql`INSERT INTO notes VALUES (1)`);

    // What a repository reads to turn a duplicate into a ConflictError.
    await expect(
      db.execute(sql`INSERT INTO notes VALUES (1)`),
    ).rejects.toMatchObject({ cause: { code: '23505' } });
  });

  it('returns the same database to every call in a file', async () => {
    await expect(createTestDatabase()).resolves.toBe(db);
  });

  it('keeps concurrent queries apart', async () => {
    const results = await Promise.all(
      [1, 2, 3].map((n) =>
        db.execute<{ n: number }>(sql`SELECT ${n}::int AS n`),
      ),
    );
    expect(results.map(({ rows }) => rows[0].n)).toEqual([1, 2, 3]);
  });

  it('rolls a failed transaction back', async () => {
    await expect(
      db.transaction(async (tx) => {
        await tx.execute(sql`INSERT INTO notes VALUES (2)`);
        throw new Error('abort');
      }),
    ).rejects.toThrow('abort');

    const { rows } = await db.execute<{ id: number }>(
      sql`SELECT id FROM notes`,
    );
    expect(rows).toEqual([{ id: 1 }]);
  });
});
