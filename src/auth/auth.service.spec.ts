import {
  AuthenticationError,
  type AuthenticationStorage,
  type EmailVerificationService,
  PasswordHasher,
  type PasswordResetService,
  RefreshTokenError,
  type TokenPair,
  type TokenService,
} from '@nestjs/authentication';
import { Logger } from '@nestjs/common';
import type { UserAccount, UsersService } from '../users/users.service.js';
import {
  InvalidEmailVerificationTokenError,
  InvalidPasswordResetTokenError,
} from './auth.errors.js';
import { AuthService } from './auth.service.js';

const PASSWORD = 'correct horse battery';
const USER_ID = '0198c0de-0000-7000-8000-000000000000';
const account = { id: USER_ID, email: 'ana@example.com' } as UserAccount;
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
    replacePasswordHash: vi.fn<UsersService['replacePasswordHash']>(),
  };
  const tokens = {
    issue: vi.fn<TokenService['issue']>(),
    refresh: vi.fn<TokenService['refresh']>(),
    revoke: vi.fn<TokenService['revoke']>(),
  };
  const emailVerification = {
    send: vi.fn<EmailVerificationService['send']>(),
    verify: vi.fn<EmailVerificationService['verify']>(),
  };
  const emailTokens = { deleteUserEmailTokens: vi.fn() };
  const passwordReset = {
    request: vi.fn<PasswordResetService['request']>(),
    reset: vi.fn<PasswordResetService['reset']>(),
  };
  const service = new AuthService(
    users as unknown as UsersService,
    passwordHasher,
    tokens as unknown as TokenService,
    emailVerification as unknown as EmailVerificationService,
    { emailTokens } as unknown as AuthenticationStorage,
    passwordReset as unknown as PasswordResetService,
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

  describe('register and the verification email', () => {
    it('mails the verification link to the new account', async () => {
      users.create.mockResolvedValue(account);

      await service.register('ana@example.com', PASSWORD);

      expect(emailVerification.send).toHaveBeenCalledExactlyOnceWith(account);
    });

    it('sends nothing when the account was not created', async () => {
      users.create.mockRejectedValue(new Error('taken'));

      await expect(
        service.register('ana@example.com', PASSWORD),
      ).rejects.toThrow('taken');
      expect(emailVerification.send).not.toHaveBeenCalled();
    });

    it('keeps the account, and logs, when the email cannot be sent', async () => {
      const error = vi.spyOn(Logger.prototype, 'error').mockReturnValue();
      users.create.mockResolvedValue(account);
      emailVerification.send.mockRejectedValue(new Error('smtp down'));

      await expect(service.register('ana@example.com', PASSWORD)).resolves.toBe(
        account,
      );
      expect(error).toHaveBeenCalledTimes(1);
      error.mockRestore();
    });
  });

  describe('verifyEmail', () => {
    it('resolves when the token verifies an address', async () => {
      emailVerification.verify.mockResolvedValue({
        userId: USER_ID,
        email: 'ana@example.com',
      });

      await expect(service.verifyEmail('token')).resolves.toBeUndefined();
      expect(emailVerification.verify).toHaveBeenCalledWith('token');
    });

    it('rejects a token that verifies nothing', async () => {
      emailVerification.verify.mockResolvedValue(null);

      await expect(service.verifyEmail('token')).rejects.toThrow(
        InvalidEmailVerificationTokenError,
      );
    });
  });

  describe('resendEmailVerification', () => {
    it('mails a new link to an unverified user, after dropping the old ones', async () => {
      const user = { ...account, emailVerified: false };

      await service.resendEmailVerification(user);

      expect(emailTokens.deleteUserEmailTokens).toHaveBeenCalledWith(
        USER_ID,
        'email-verification',
      );
      expect(emailVerification.send).toHaveBeenCalledExactlyOnceWith(user);
      expect(
        emailTokens.deleteUserEmailTokens.mock.invocationCallOrder[0],
      ).toBeLessThan(emailVerification.send.mock.invocationCallOrder[0]);
    });

    it('sends nothing to a verified user', async () => {
      await service.resendEmailVerification({
        ...account,
        emailVerified: true,
      });

      expect(emailTokens.deleteUserEmailTokens).not.toHaveBeenCalled();
      expect(emailVerification.send).not.toHaveBeenCalled();
    });

    it('rejects when the email cannot be sent', async () => {
      emailVerification.send.mockRejectedValue(new Error('smtp down'));

      await expect(
        service.resendEmailVerification({ ...account, emailVerified: false }),
      ).rejects.toThrow('smtp down');
    });
  });

  describe('requestPasswordReset', () => {
    it('hands the address to the package, which answers before looking it up', () => {
      expect(service.requestPasswordReset('ana@example.com')).toBeUndefined();

      expect(passwordReset.request).toHaveBeenCalledExactlyOnceWith(
        'ana@example.com',
      );
    });
  });

  describe('resetPassword', () => {
    it('resolves when the token sets the password', async () => {
      passwordReset.reset.mockResolvedValue({ userId: USER_ID });

      await expect(
        service.resetPassword('token', PASSWORD),
      ).resolves.toBeUndefined();
      expect(passwordReset.reset).toHaveBeenCalledWith('token', PASSWORD);
    });

    it('rejects a token that resets nothing', async () => {
      passwordReset.reset.mockResolvedValue(null);

      await expect(service.resetPassword('token', PASSWORD)).rejects.toThrow(
        InvalidPasswordResetTokenError,
      );
    });
  });

  describe('login', () => {
    it('issues an access token and a refresh token for the user', async () => {
      users.findCredentialsByEmail.mockResolvedValue({
        id: USER_ID,
        email: 'ana@example.com',
        passwordHash,
      });

      await expect(service.login('ana@example.com', PASSWORD)).resolves.toEqual(
        PAIR,
      );
      expect(tokens.issue).toHaveBeenCalledWith(USER_ID, {
        method: 'password',
      });
      expect(users.replacePasswordHash).not.toHaveBeenCalled();
    });

    it('rejects a wrong password and an unknown email the same way, after checking a password', async () => {
      const verify = vi.spyOn(passwordHasher, 'verify');
      users.findCredentialsByEmail.mockResolvedValueOnce({
        id: USER_ID,
        email: 'ana@example.com',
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

    it('upgrades a hash made with another cost, only over the hash it checked', async () => {
      const oldHash = await new PasswordHasher({ logN: 11 }).hash(PASSWORD);
      users.findCredentialsByEmail.mockResolvedValue({
        id: USER_ID,
        email: 'ana@example.com',
        passwordHash: oldHash,
      });
      users.replacePasswordHash.mockResolvedValue(true);

      await service.login('ana@example.com', PASSWORD);

      const [id, current, newHash] = users.replacePasswordHash.mock.calls[0];
      expect(id).toBe(USER_ID);
      expect(current).toBe(oldHash);
      expect(passwordHasher.needsRehash(newHash)).toBe(false);
      await expect(passwordHasher.verify(PASSWORD, newHash)).resolves.toBe(
        true,
      );
    });

    it('still signs in when a concurrent login upgraded the hash first', async () => {
      const oldHash = await new PasswordHasher({ logN: 11 }).hash(PASSWORD);
      users.findCredentialsByEmail
        .mockResolvedValueOnce({
          id: USER_ID,
          email: 'ana@example.com',
          passwordHash: oldHash,
        })
        .mockResolvedValueOnce({
          id: USER_ID,
          email: 'ana@example.com',
          passwordHash,
        });
      users.replacePasswordHash.mockResolvedValue(false);

      await expect(service.login('ana@example.com', PASSWORD)).resolves.toEqual(
        PAIR,
      );
    });

    it('refuses the login when a password reset finished before the upgrade was written', async () => {
      const oldHash = await new PasswordHasher({ logN: 11 }).hash(PASSWORD);
      const resetHash = await passwordHasher.hash('the new password');
      users.findCredentialsByEmail
        .mockResolvedValueOnce({
          id: USER_ID,
          email: 'ana@example.com',
          passwordHash: oldHash,
        })
        .mockResolvedValueOnce({
          id: USER_ID,
          email: 'ana@example.com',
          passwordHash: resetHash,
        });
      users.replacePasswordHash.mockResolvedValue(false);

      await expect(
        service.login('ana@example.com', PASSWORD),
      ).rejects.toMatchObject({ code: 'invalid_credentials' });
      expect(tokens.issue).not.toHaveBeenCalled();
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
