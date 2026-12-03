import { Test } from '@nestjs/testing';
import { UserNotFoundError } from './users.errors.js';
import { UsersRepository } from './users.repository.js';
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
const { passwordHash: _passwordHash, ...account } = user;

describe('UsersService', () => {
  const create = vi.fn<UsersRepository['create']>();
  const findById = vi.fn<UsersRepository['findById']>();
  const findByEmail = vi.fn<UsersRepository['findByEmail']>();
  const findPage = vi.fn<UsersRepository['findPage']>();
  const setEmailVerified = vi.fn<UsersRepository['setEmailVerified']>();
  const setPasswordHash = vi.fn<UsersRepository['setPasswordHash']>();
  const replacePasswordHash = vi.fn<UsersRepository['replacePasswordHash']>();
  const setRoleByEmail = vi.fn<UsersRepository['setRoleByEmail']>();
  let service: UsersService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        UsersService,
        {
          provide: UsersRepository,
          useValue: {
            create,
            findById,
            findByEmail,
            findPage,
            setEmailVerified,
            setPasswordHash,
            replacePasswordHash,
            setRoleByEmail,
          },
        },
      ],
    }).compile();
    service = moduleRef.get(UsersService);
  });

  beforeEach(() => {
    vi.resetAllMocks();
  });

  describe('create', () => {
    it('stores the email trimmed and in lower case', async () => {
      create.mockResolvedValue(user);

      await expect(
        service.create({ email: ' Ana@Example.COM ', passwordHash: 'hash' }),
      ).resolves.toEqual(account);
      expect(create).toHaveBeenCalledWith({
        email: 'ana@example.com',
        passwordHash: 'hash',
      });
    });
  });

  describe('list', () => {
    it('resolves with the page, without the password hashes', async () => {
      findPage.mockResolvedValue({ items: [user], nextCursor: user.id });

      await expect(service.list({ limit: 1 })).resolves.toEqual({
        items: [account],
        nextCursor: user.id,
      });
      expect(findPage).toHaveBeenCalledWith({ limit: 1 });
    });
  });

  describe('markEmailVerified', () => {
    it('compares the email as it is stored, and tells whether it matched', async () => {
      setEmailVerified.mockResolvedValue(true);

      await expect(
        service.markEmailVerified(user.id, ' Ana@Example.COM '),
      ).resolves.toBe(true);
      expect(setEmailVerified).toHaveBeenCalledWith(user.id, 'ana@example.com');
    });
  });

  describe('replacePasswordHash', () => {
    it.each([true, false])(
      'replaces the hash read with the new one, and resolves %s as the repository does',
      async (replaced) => {
        replacePasswordHash.mockResolvedValue(replaced);

        await expect(
          service.replacePasswordHash(user.id, 'current', 'replacement'),
        ).resolves.toBe(replaced);
        expect(replacePasswordHash).toHaveBeenCalledWith(
          user.id,
          'current',
          'replacement',
        );
      },
    );
  });

  describe('findById', () => {
    it('resolves with the user, without the password hash', async () => {
      findById.mockResolvedValue(user);

      await expect(service.findById(user.id)).resolves.toEqual(account);
    });

    it('resolves with undefined when there is no such user', async () => {
      findById.mockResolvedValue(undefined);

      await expect(service.findById(user.id)).resolves.toBeUndefined();
    });
  });

  describe('findCredentialsByEmail', () => {
    it('looks the email up trimmed and in lower case', async () => {
      findByEmail.mockResolvedValue(user);

      await expect(
        service.findCredentialsByEmail(' Ana@Example.COM '),
      ).resolves.toEqual({
        id: user.id,
        email: 'ana@example.com',
        passwordHash: 'hash',
      });
      expect(findByEmail).toHaveBeenCalledWith('ana@example.com');
    });

    it('resolves with undefined when no user has the email', async () => {
      findByEmail.mockResolvedValue(undefined);

      await expect(
        service.findCredentialsByEmail('ghost@example.com'),
      ).resolves.toBeUndefined();
    });
  });

  describe('promoteToAdmin', () => {
    it('makes the user with the email an admin, whatever its casing', async () => {
      setRoleByEmail.mockResolvedValue({ ...user, role: 'admin' });

      await expect(service.promoteToAdmin('Ana@Example.com')).resolves.toEqual({
        ...account,
        role: 'admin',
      });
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
