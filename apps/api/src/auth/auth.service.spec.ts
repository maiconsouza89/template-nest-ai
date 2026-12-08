import {
  AuthenticationError,
  AuthenticationStorage,
  EmailVerificationService,
  PasswordHasher,
  PasswordResetService,
  RefreshTokenError,
  type TokenPair,
  TokenService,
} from '@nestjs/authentication';
import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { OrganizationsService } from '../organizations/organizations.service.js';
import { type UserAccount, UsersService } from '../users/users.service.js';
import {
  InvalidEmailVerificationTokenError,
  InvalidPasswordResetTokenError,
} from './auth.errors.js';
import { AuthService } from './auth.service.js';

const PASSWORD = 'correct horse battery';
const account = {
  id: '0198c0de-0000-7000-8000-000000000000',
  email: 'ana@example.com',
  emailVerified: false,
} as UserAccount;
const created = {
  owner: account,
  organization: {
    id: '0198c0de-0000-7000-8000-000000000001',
    name: 'Acme',
    role: 'owner',
    createdAt: new Date('2026-01-01T00:00:00Z'),
    updatedAt: new Date('2026-01-01T00:00:00Z'),
  },
} as const;
const pair: TokenPair = {
  accessToken: 'jwt',
  expiresIn: 900,
  refreshToken: 'opaque',
};

describe('AuthService', () => {
  // The cheapest cost: the default takes ~0.3 s per hash.
  const passwordHasher = new PasswordHasher({ logN: 10 });
  const users = {
    findCredentialsByEmail: vi.fn<UsersService['findCredentialsByEmail']>(),
  };
  const organizations = {
    createWithOwner: vi.fn<OrganizationsService['createWithOwner']>(),
    createFromInvitation: vi.fn<OrganizationsService['createFromInvitation']>(),
  };
  const tokens = {
    issue: vi.fn<TokenService['issue']>(),
    refresh: vi.fn<TokenService['refresh']>(),
  };
  const emailVerification = {
    send: vi.fn<EmailVerificationService['send']>(),
    verify: vi.fn<EmailVerificationService['verify']>(),
  };
  const emailTokens = { deleteUserEmailTokens: vi.fn() };
  const passwordReset = { reset: vi.fn<PasswordResetService['reset']>() };
  let service: AuthService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: UsersService, useValue: users },
        { provide: OrganizationsService, useValue: organizations },
        { provide: PasswordHasher, useValue: passwordHasher },
        { provide: TokenService, useValue: tokens },
        { provide: EmailVerificationService, useValue: emailVerification },
        { provide: AuthenticationStorage, useValue: { emailTokens } },
        { provide: PasswordResetService, useValue: passwordReset },
      ],
    }).compile();
    service = moduleRef.get(AuthService);
  });

  beforeEach(() => {
    vi.resetAllMocks();
  });

  describe('register', () => {
    const signUp = {
      email: account.email,
      password: PASSWORD,
      organizationName: 'Acme',
    };

    it('creates the account with a hash of the password, and its organization, then mails the verification link', async () => {
      organizations.createWithOwner.mockResolvedValue(created);

      await expect(service.register(signUp)).resolves.toBe(account);

      const [owner, name] = organizations.createWithOwner.mock.calls[0];
      expect(name).toBe('Acme');
      await expect(
        passwordHasher.verify(PASSWORD, owner.passwordHash),
      ).resolves.toBe(true);
      expect(emailVerification.send).toHaveBeenCalledExactlyOnceWith(account);
    });

    it('mails nothing when the account is not created', async () => {
      organizations.createWithOwner.mockRejectedValue(new Error('taken'));

      await expect(service.register(signUp)).rejects.toThrow('taken');
      expect(emailVerification.send).not.toHaveBeenCalled();
    });

    it('keeps the account, and logs, when the email cannot be sent', async () => {
      const error = vi.spyOn(Logger.prototype, 'error').mockReturnValue();
      organizations.createWithOwner.mockResolvedValue(created);
      emailVerification.send.mockRejectedValue(new Error('smtp down'));

      await expect(service.register(signUp)).resolves.toBe(account);
      expect(error).toHaveBeenCalledTimes(1);
    });

    it('from an invitation, creates the account through it, with a hash of the password, and mails nothing', async () => {
      const member = { ...account, emailVerified: true };
      organizations.createFromInvitation.mockResolvedValue(member);

      await expect(
        service.register({
          email: account.email,
          password: PASSWORD,
          invitationToken: 'invitation',
        }),
      ).resolves.toBe(member);

      const [created, token] = organizations.createFromInvitation.mock.calls[0];
      expect(token).toBe('invitation');
      await expect(
        passwordHasher.verify(PASSWORD, created.passwordHash),
      ).resolves.toBe(true);
      expect(organizations.createWithOwner).not.toHaveBeenCalled();
      expect(emailVerification.send).not.toHaveBeenCalled();
    });
  });

  describe('verifyEmail', () => {
    it('rejects a token that verifies nothing', async () => {
      emailVerification.verify.mockResolvedValue(null);

      await expect(service.verifyEmail('token')).rejects.toThrow(
        InvalidEmailVerificationTokenError,
      );
    });
  });

  describe('resendEmailVerification', () => {
    it('mails a new link to an unverified user, after dropping the old ones', async () => {
      await service.resendEmailVerification(account);

      expect(emailTokens.deleteUserEmailTokens).toHaveBeenCalledWith(
        account.id,
        'email-verification',
      );
      expect(emailVerification.send).toHaveBeenCalledExactlyOnceWith(account);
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
  });

  describe('login', () => {
    it('issues the tokens of the user', async () => {
      users.findCredentialsByEmail.mockResolvedValue({
        id: account.id,
        email: account.email,
        passwordHash: await passwordHasher.hash(PASSWORD),
      });
      tokens.issue.mockResolvedValue(pair);

      await expect(service.login(account.email, PASSWORD)).resolves.toEqual(
        pair,
      );
      expect(tokens.issue).toHaveBeenCalledWith(account.id, {
        method: 'password',
      });
    });

    it('rejects a wrong password and an unknown email the same way, after checking a password', async () => {
      const verify = vi.spyOn(passwordHasher, 'verify');
      users.findCredentialsByEmail.mockResolvedValueOnce({
        id: account.id,
        email: account.email,
        passwordHash: await passwordHasher.hash(PASSWORD),
      });
      const wrongPassword = await service
        .login(account.email, 'not the password')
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
  });

  describe('refresh', () => {
    it.each(['invalid', 'expired', 'reused'] as const)(
      'rejects an %s token the same way, keeping the reason as the cause',
      async (reason) => {
        vi.spyOn(Logger.prototype, 'warn').mockReturnValue();
        const refused = new RefreshTokenError(reason);
        tokens.refresh.mockRejectedValue(refused);

        const error = await service
          .refresh('opaque')
          .catch((thrown: unknown) => thrown);

        expect(error).toBeInstanceOf(AuthenticationError);
        expect(error).toMatchObject({
          message: 'Invalid refresh token.',
          code: 'invalid_refresh_token',
          cause: refused,
        });
      },
    );

    it('logs a reuse, the sign of a stolen token, without the token', async () => {
      const warn = vi.spyOn(Logger.prototype, 'warn').mockReturnValue();
      tokens.refresh.mockRejectedValue(new RefreshTokenError('reused'));

      await service.refresh('opaque').catch(() => undefined);

      expect(warn).toHaveBeenCalledTimes(1);
      expect(warn.mock.calls[0].join(' ')).not.toContain('opaque');
    });

    it('lets other failures through', async () => {
      const outage = new Error('connection refused');
      tokens.refresh.mockRejectedValue(outage);

      await expect(service.refresh('opaque')).rejects.toBe(outage);
    });
  });

  describe('resetPassword', () => {
    it('rejects a token that resets nothing', async () => {
      passwordReset.reset.mockResolvedValue(null);

      await expect(service.resetPassword('token', PASSWORD)).rejects.toThrow(
        InvalidPasswordResetTokenError,
      );
    });
  });
});
