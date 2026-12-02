import { EXIT, migrateForRelease } from './migrate.cli.js';

describe('db:migrate:release', () => {
  const output = { log: vi.fn(), error: vi.fn() };
  const migrate = vi.fn();

  beforeEach(() => {
    vi.resetAllMocks();
  });

  it('applies the migrations and exits with 0', async () => {
    await expect(migrateForRelease(migrate, output)).resolves.toBe(EXIT.ok);
    expect(migrate).toHaveBeenCalledOnce();
    expect(output.error).not.toHaveBeenCalled();
  });

  it('exits with 1 and reports the error when the migration fails', async () => {
    const failure = new Error('relation "users" already exists');
    migrate.mockRejectedValue(failure);

    await expect(migrateForRelease(migrate, output)).resolves.toBe(EXIT.failed);
    expect(output.error).toHaveBeenCalledWith(expect.any(String), failure);
    expect(output.log).not.toHaveBeenCalled();
  });
});
