import { sql } from 'drizzle-orm';
import { createTestDatabase } from './test-database.js';

// The other file of this folder creates `notes` in its own database. Whatever
// the order the two run in, this one must not see it.
it('gives each test file its own database', async () => {
  const db = await createTestDatabase();
  const { rows } = await db.execute<{ notes: string | null }>(
    sql`SELECT to_regclass('notes') AS notes`,
  );
  expect(rows[0].notes).toBeNull();
});
