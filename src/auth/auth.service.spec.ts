import {
  AuthenticationError,
  PasswordHasher,
  type TokenService,
} from '@nestjs/authentication';
import type { UserAccount, UsersService } from '../users/users.service.js';
import { AuthService } from './auth.service.js';

const PASSWORD = 'correct horse battery';
const USER_ID = '0198c0de-0000-7000-8000-000000000000';

describe('AuthService', () => {
  // The cheapest cost: the default takes ~0.3 s per hash.
  const passwordHasher = new PasswordHasher({ logN: 10 });
  const users = {
    create: vi.fn<UsersService['create']>(),
    findCredentialsByEmail: vi.fn<UsersService['findCredentialsByEmail']>(),
    setPasswordHash: vi.fn<UsersService['setPasswordHash']>(),
  };
  const issue = vi.fn<TokenService['issue']>();
  const service = new AuthService(
    users as unknown as UsersService,
    passwordHasher,
    { issue } as unknown as TokenService,
  );
  let passwordHash: string;

  beforeAll(async () => {
    passwordHash = await passwordHasher.hash(PASSWORD);
  });

  beforeEach(() => {
    vi.resetAllMocks();
    issue.mockResolvedValue({ accessToken: 'jwt', expiresIn: 900 });
  });

  describe('register', () => {
    it('stores a hash of the password, never the password', async () => {
      const account = { id: USER_ID } as UserAccount;
      users.create.mockResolvedValue(account);

      await expect(service.register('ana@example.com', PASSWORD)).resolves.toBe(
        account,
      );

      const [created] = users.create.mock.calls[0];
      expect(created.email).toBe('ana@example.com');
      expect(created.passwordHash).not.toContain(PASSWORD);
      await expect(
        passwordHasher.verify(PASSWORD, created.passwordHash),
      ).resolves.toBe(true);
    });
  });

  describe('login', () => {
    it('issues an access token for the user', async () => {
      users.findCredentialsByEmail.mockResolvedValue({
        id: USER_ID,
        passwordHash,
      });

      await expect(service.login('ana@example.com', PASSWORD)).resolves.toEqual(
        { accessToken: 'jwt', expiresIn: 900 },
      );
      expect(issue).toHaveBeenCalledWith(USER_ID, { method: 'password' });
      expect(users.setPasswordHash).not.toHaveBeenCalled();
    });

    it('rejects a wrong password and an unknown email the same way, after checking a password', async () => {
      const verify = vi.spyOn(passwordHasher, 'verify');
      users.findCredentialsByEmail.mockResolvedValueOnce({
        id: USER_ID,
        passwordHash,
      });
      const wrongPassword = await service
        .login('ana@example.com', 'not the password')
        .catch((error: unknown) => error);
      users.findCredentialsByEmail.mockResolvedValueOnce(undefined);
      const unknownEmail = await service
        .login('ghost@example.com', PASSWORD)
        .catch((error: unknown) => error);

      expect(wrongPassword).toBeInstanceOf(AuthenticationError);
      expect(wrongPassword).toMatchObject({ code: 'invalid_credentials' });
      expect(unknownEmail).toEqual(wrongPassword);
      // With no user the hasher still runs, against its dummy hash, so the
      // answer takes as long.
      expect(verify).toHaveBeenLastCalledWith(PASSWORD, undefined);
      expect(issue).not.toHaveBeenCalled();
    });

    it('upgrades a hash made with another cost', async () => {
      const oldHash = await new PasswordHasher({ logN: 11 }).hash(PASSWORD);
      users.findCredentialsByEmail.mockResolvedValue({
        id: USER_ID,
        passwordHash: oldHash,
      });

      await service.login('ana@example.com', PASSWORD);

      const [id, newHash] = users.setPasswordHash.mock.calls[0];
      expect(id).toBe(USER_ID);
      expect(passwordHasher.needsRehash(newHash)).toBe(false);
      await expect(passwordHasher.verify(PASSWORD, newHash)).resolves.toBe(
        true,
      );
    });
  });
});
