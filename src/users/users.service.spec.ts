import { UserNotFoundError } from './users.errors.js';
import type { UsersRepository } from './users.repository.js';
import { UsersService } from './users.service.js';
import type { User } from './users.table.js';

const user: User = {
  id: '0198c0de-0000-7000-8000-000000000000',
  email: 'ana@example.com',
  passwordHash: 'hash',
  emailVerified: false,
  role: 'user',
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
};

describe('UsersService', () => {
  const create = vi.fn<UsersRepository['create']>();
  const setRoleByEmail = vi.fn<UsersRepository['setRoleByEmail']>();
  const service = new UsersService({ create, setRoleByEmail });

  beforeEach(() => {
    vi.resetAllMocks();
  });

  describe('create', () => {
    it('stores the email trimmed and in lower case', async () => {
      create.mockResolvedValue(user);

      await expect(
        service.create({ email: ' Ana@Example.COM ', passwordHash: 'hash' }),
      ).resolves.toBe(user);
      expect(create).toHaveBeenCalledWith({
        email: 'ana@example.com',
        passwordHash: 'hash',
      });
    });
  });

  describe('promoteToAdmin', () => {
    it('makes the user with the email an admin, whatever its casing', async () => {
      const admin: User = { ...user, role: 'admin' };
      setRoleByEmail.mockResolvedValue(admin);

      await expect(service.promoteToAdmin('Ana@Example.com')).resolves.toBe(
        admin,
      );
      expect(setRoleByEmail).toHaveBeenCalledWith('ana@example.com', 'admin');
    });

    it('rejects when no user has the email', async () => {
      setRoleByEmail.mockResolvedValue(undefined);

      await expect(service.promoteToAdmin('ghost@example.com')).rejects.toThrow(
        UserNotFoundError,
      );
    });
  });
});
