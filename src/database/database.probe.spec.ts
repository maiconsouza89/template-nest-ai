import type { Database } from './database.js';
import { DatabaseProbe } from './database.probe.js';

const probeFailingWith = (error: unknown) =>
  new DatabaseProbe({
    execute: vi.fn().mockRejectedValue(error),
  } as unknown as Database);

describe('DatabaseProbe', () => {
  it('resolves when the database answers', async () => {
    const probe = new DatabaseProbe({
      execute: vi.fn().mockResolvedValue({ rows: [] }),
    } as unknown as Database);

    await expect(probe.ping()).resolves.toBeUndefined();
  });

  it("rejects with the driver's error, not Drizzle's wrapper", async () => {
    const refused = new Error('connect ECONNREFUSED 127.0.0.1:5432');
    const probe = probeFailingWith(
      new Error('Failed query: SELECT 1', { cause: refused }),
    );

    await expect(probe.ping()).rejects.toBe(refused);
  });

  it('names every reason when no address of the host connects', async () => {
    const refused = new AggregateError([
      new Error('connect ECONNREFUSED ::1:5432'),
      new Error('connect ECONNREFUSED 127.0.0.1:5432'),
    ]);
    const probe = probeFailingWith(
      new Error('Failed query: SELECT 1', { cause: refused }),
    );

    await expect(probe.ping()).rejects.toThrow(
      'connect ECONNREFUSED ::1:5432; connect ECONNREFUSED 127.0.0.1:5432',
    );
  });
});
