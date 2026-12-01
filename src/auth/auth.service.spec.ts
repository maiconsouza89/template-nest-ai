import {
  AuthenticationError,
  PasswordHasher,
  RefreshTokenError,
  type TokenPair,
  type TokenService,
} from '@nestjs/authentication';
import { Logger } from '@nestjs/common';
import type { UserAccount, UsersService } from '../users/users.service.js';
import { AuthService } from './auth.service.js';

const PASSWORD = 'correct horse battery';
const USER_ID = '0198c0de-0000-7000-8000-000000000000';
const PAIR: TokenPair = {
  accessToken: 'jwt',
  expiresIn: 900,
  refreshToken: 'opaque',
};

describe('AuthService', () => {
  // The cheapest cost: the default takes ~0.3 s per hash.
  const passwordHasher = new PasswordHasher({ logN: 10 });
  const users = {
    create: vi.fn<UsersService['create']>(),
    findCredentialsByEmail: vi.fn<UsersService['findCredentialsByEmail']>(),
    setPasswordHash: vi.fn<UsersService['setPasswordHash']>(),
  };
  const tokens = {
    issue: vi.fn<TokenService['issue']>(),
    refresh: vi.fn<TokenService['refresh']>(),
    revoke: vi.fn<TokenService['revoke']>(),
  };
  const service = new AuthService(
    users as unknown as UsersService,
    passwordHasher,
    tokens as unknown as TokenService,
  );
  let passwordHash: string;

  beforeAll(async () => {
    passwordHash = await passwordHasher.hash(PASSWORD);
  });

  beforeEach(() => {
    vi.resetAllMocks();
    tokens.issue.mockResolvedValue(PAIR);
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
    it('issues an access token and a refresh token for the user', async () => {
      users.findCredentialsByEmail.mockResolvedValue({
        id: USER_ID,
        passwordHash,
      });

      await expect(service.login('ana@example.com', PASSWORD)).resolves.toEqual(
        PAIR,
      );
      expect(tokens.issue).toHaveBeenCalledWith(USER_ID, {
        method: 'password',
      });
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
      expect(tokens.issue).not.toHaveBeenCalled();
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

  describe('refresh', () => {
    it('exchanges the refresh token for a new pair', async () => {
      tokens.refresh.mockResolvedValue(PAIR);

      await expect(service.refresh('opaque')).resolves.toEqual(PAIR);
      expect(tokens.refresh).toHaveBeenCalledWith('opaque');
    });

    it.each(['invalid', 'expired', 'reused'] as const)(
      'rejects an %s token the same way, keeping the reason as the cause',
      async (reason) => {
        const refused = new RefreshTokenError(reason);
        tokens.refresh.mockRejectedValue(refused);

        const error = await service
          .refresh('opaque')
          .catch((thrown: unknown) => thrown);

        expect(error).toBeInstanceOf(AuthenticationError);
        expect(error).not.toBeInstanceOf(RefreshTokenError);
        expect(error).toMatchObject({
          message: 'Invalid refresh token.',
          code: 'invalid_refresh_token',
          cause: refused,
        });
      },
    );

    it('logs a reuse, the sign of a stolen token, and nothing else', async () => {
      const warn = vi.spyOn(Logger.prototype, 'warn').mockReturnValue();
      tokens.refresh.mockRejectedValueOnce(new RefreshTokenError('expired'));
      await service.refresh('opaque').catch(() => undefined);
      expect(warn).not.toHaveBeenCalled();

      tokens.refresh.mockRejectedValueOnce(new RefreshTokenError('reused'));
      await service.refresh('opaque').catch(() => undefined);

      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn.mock.calls[0].join(' ')).not.toContain('opaque');
      warn.mockRestore();
    });

    it('lets other failures through', async () => {
      const outage = new Error('connection refused');
      tokens.refresh.mockRejectedValue(outage);

      await expect(service.refresh('opaque')).rejects.toBe(outage);
    });
  });

  describe('logout', () => {
    it.each([true, false])(
      'revokes the family of the token, known (%s) or not',
      async (known) => {
        tokens.revoke.mockResolvedValue(known);

        await expect(service.logout('opaque')).resolves.toBeUndefined();
        expect(tokens.revoke).toHaveBeenCalledWith('opaque');
      },
    );
  });
});
