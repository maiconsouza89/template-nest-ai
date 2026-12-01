import { EXIT, promote } from './users.cli.js';
import { UserNotFoundError } from './users.errors.js';

describe('users:promote', () => {
  const output = { log: vi.fn(), error: vi.fn() };
  const promoteToAdmin = vi.fn();
  const connect = vi.fn();

  beforeEach(() => {
    vi.resetAllMocks();
    connect.mockResolvedValue({ promoteToAdmin });
  });

  it('promotes the user and exits with 0', async () => {
    promoteToAdmin.mockResolvedValue({
      email: 'ana@example.com',
      emailVerified: true,
    });

    await expect(promote(['Ana@example.com'], connect, output)).resolves.toBe(
      EXIT.ok,
    );
    expect(promoteToAdmin).toHaveBeenCalledWith('Ana@example.com');
    expect(output.log.mock.calls).toEqual([
      ['ana@example.com is now an admin.'],
    ]);
  });

  it('warns when the promoted account has not verified its email', async () => {
    promoteToAdmin.mockResolvedValue({
      email: 'ana@example.com',
      emailVerified: false,
    });

    await expect(promote(['ana@example.com'], connect, output)).resolves.toBe(
      EXIT.ok,
    );
    expect(output.log).toHaveBeenCalledWith(
      expect.stringContaining('has not verified its email'),
    );
  });

  it('exits with 1 when no user has the email', async () => {
    promoteToAdmin.mockRejectedValue(new UserNotFoundError());

    await expect(promote(['ghost@example.com'], connect, output)).resolves.toBe(
      1,
    );
    expect(output.error).toHaveBeenCalledWith(
      expect.stringContaining('ghost@example.com'),
    );
  });

  it.each([[[]], [['']], [['a@example.com', 'b@example.com']]])(
    'exits with 2 and the usage for the arguments %j, without connecting',
    async (args) => {
      await expect(promote(args, connect, output)).resolves.toBe(2);
      expect(connect).not.toHaveBeenCalled();
      expect(output.error).toHaveBeenCalledWith(
        expect.stringContaining('Usage'),
      );
    },
  );

  it('exits with 3 when the command itself fails', async () => {
    const failure = new Error('connection refused');
    promoteToAdmin.mockRejectedValue(failure);

    await expect(promote(['ana@example.com'], connect, output)).resolves.toBe(
      3,
    );
    expect(output.error).toHaveBeenCalledWith(expect.any(String), failure);
  });

  it('exits with 3 when it cannot connect', async () => {
    connect.mockRejectedValue(new Error('Config validation error'));

    await expect(promote(['ana@example.com'], connect, output)).resolves.toBe(
      3,
    );
  });
});
