import { Test } from '@nestjs/testing';
import { UserNotFoundError } from './users.errors.js';
import { UsersRepository } from './users.repository.js';
import { personLabel, UsersService } from './users.service.js';
import type { User } from './users.table.js';

const user: User = {
  id: '0198c0de-0000-7000-8000-000000000000',
  email: 'ana@example.com',
  name: 'Ana Souza',
  passwordHash: 'hash',
  emailVerified: false,
  role: 'user',
  createdAt: new Date('2026-01-01T00:00:00Z'),
  updatedAt: new Date('2026-01-01T00:00:00Z'),
};
const { passwordHash: _passwordHash, ...account } = user;

describe('UsersService', () => {
  const repository = {
    create: vi.fn<UsersRepository['create']>(),
    findById: vi.fn<UsersRepository['findById']>(),
    findByEmail: vi.fn<UsersRepository['findByEmail']>(),
    findPage: vi.fn<UsersRepository['findPage']>(),
    setEmailVerified: vi.fn<UsersRepository['setEmailVerified']>(),
    setRoleByEmail: vi.fn<UsersRepository['setRoleByEmail']>(),
    setName: vi.fn<UsersRepository['setName']>(),
  };
  let service: UsersService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        UsersService,
        { provide: UsersRepository, useValue: repository },
      ],
    }).compile();
    service = moduleRef.get(UsersService);
  });

  beforeEach(() => {
    vi.resetAllMocks();
  });

  describe('create', () => {
    it('stores the email trimmed and in lower case', async () => {
      repository.create.mockResolvedValue(user);

      await expect(
        service.create({ email: ' Ana@Example.COM ', passwordHash: 'hash' }),
      ).resolves.toEqual(account);
      expect(repository.create).toHaveBeenCalledWith({
        email: 'ana@example.com',
        passwordHash: 'hash',
      });
    });
  });

  describe('findById', () => {
    it('resolves with the user, without the password hash', async () => {
      repository.findById.mockResolvedValue(user);

      await expect(service.findById(user.id)).resolves.toEqual(account);
    });

    it('resolves with undefined when there is no such user', async () => {
      repository.findById.mockResolvedValue(undefined);

      await expect(service.findById(user.id)).resolves.toBeUndefined();
    });
  });

  describe('list', () => {
    it('resolves with the page, without the password hashes', async () => {
      repository.findPage.mockResolvedValue({
        items: [user],
        nextCursor: user.id,
      });

      await expect(service.list({ limit: 1 })).resolves.toEqual({
        items: [account],
        nextCursor: user.id,
      });
    });
  });

  describe('findCredentialsByEmail', () => {
    it('looks the email up trimmed and in lower case', async () => {
      repository.findByEmail.mockResolvedValue(user);

      await expect(
        service.findCredentialsByEmail(' Ana@Example.COM '),
      ).resolves.toEqual({
        id: user.id,
        email: 'ana@example.com',
        passwordHash: 'hash',
      });
      expect(repository.findByEmail).toHaveBeenCalledWith('ana@example.com');
    });
  });

  describe('markEmailVerified', () => {
    it('compares the email as it is stored', async () => {
      repository.setEmailVerified.mockResolvedValue(true);

      await expect(
        service.markEmailVerified(user.id, ' Ana@Example.COM '),
      ).resolves.toBe(true);
      expect(repository.setEmailVerified).toHaveBeenCalledWith(
        user.id,
        'ana@example.com',
      );
    });
  });

  describe('promoteToAdmin', () => {
    it('makes the user with the email an admin, whatever its casing', async () => {
      repository.setRoleByEmail.mockResolvedValue({ ...user, role: 'admin' });

      await expect(service.promoteToAdmin('Ana@Example.com')).resolves.toEqual({
        ...account,
        role: 'admin',
      });
      expect(repository.setRoleByEmail).toHaveBeenCalledWith(
        'ana@example.com',
        'admin',
      );
    });

    it('rejects when no user has the email', async () => {
      repository.setRoleByEmail.mockResolvedValue(undefined);

      await expect(service.promoteToAdmin('ghost@example.com')).rejects.toThrow(
        UserNotFoundError,
      );
    });
  });

  describe('rename', () => {
    it('resolves with the account, with the new name', async () => {
      repository.setName.mockResolvedValue({ ...user, name: 'Ana Lima' });

      await expect(service.rename(user.id, 'Ana Lima')).resolves.toEqual({
        ...account,
        name: 'Ana Lima',
      });
      expect(repository.setName).toHaveBeenCalledWith(user.id, 'Ana Lima');
    });

    it('rejects when the account is gone', async () => {
      repository.setName.mockResolvedValue(undefined);

      await expect(service.rename(user.id, 'Ana')).rejects.toThrow(
        UserNotFoundError,
      );
    });
  });
});

describe('personLabel', () => {
  it('names the person by the name and the email', () => {
    expect(personLabel({ name: 'Ana Souza', email: 'ana@example.com' })).toBe(
      'Ana Souza (ana@example.com)',
    );
  });

  it('names the person by the email alone when the account has no name', () => {
    expect(personLabel({ name: null, email: 'bia@example.com' })).toBe(
      'bia@example.com',
    );
  });
});
