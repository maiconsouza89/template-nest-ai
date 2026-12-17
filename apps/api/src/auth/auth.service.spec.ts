import {
  AuthenticationError,
  AuthenticationStorage,
  EmailVerificationService,
  PasswordHasher,
  PasswordResetService,
  SessionService,
  SignInService,
} from '@nestjs/authentication';
import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { OrganizationsService } from '../organizations/organizations.service.js';
import { type UserAccount, UsersService } from '../users/users.service.js';
import {
  InvalidEmailVerificationTokenError,
  InvalidPasswordError,
  InvalidPasswordResetTokenError,
} from './auth.errors.js';
import { AuthService } from './auth.service.js';
import { PasswordChangedNotifier } from './password-changed.notifier.js';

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
    logoKey: null,
    role: 'owner',
    memberCount: 1,
    ownerCount: 1,
    createdAt: new Date('2026-01-01T00:00:00Z'),
    updatedAt: new Date('2026-01-01T00:00:00Z'),
  },
} as const;

describe('AuthService', () => {
  // The cheapest cost: the default takes ~0.3 s per hash.
  const passwordHasher = new PasswordHasher({ logN: 10 });
  const users = {
    findCredentialsByEmail: vi.fn<UsersService['findCredentialsByEmail']>(),
    findById: vi.fn<UsersService['findById']>(),
    findCredentialsById: vi.fn<UsersService['findCredentialsById']>(),
    replacePasswordHash: vi.fn<UsersService['replacePasswordHash']>(),
  };
  const organizations = {
    createWithOwner: vi.fn<OrganizationsService['createWithOwner']>(),
    createFromInvitation: vi.fn<OrganizationsService['createFromInvitation']>(),
  };
  const signInService = {
    signIn: vi.fn<SignInService['signIn']>(),
    signOut: vi.fn<SignInService['signOut']>(),
    rotateSession: vi.fn<SignInService['rotateSession']>(),
  };
  const sessions = { revokeAll: vi.fn<SessionService['revokeAll']>() };
  const passwordChangedNotifier = {
    passwordChanged: vi.fn<PasswordChangedNotifier['passwordChanged']>(),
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
        { provide: SignInService, useValue: signInService },
        { provide: EmailVerificationService, useValue: emailVerification },
        { provide: AuthenticationStorage, useValue: { emailTokens } },
        { provide: PasswordResetService, useValue: passwordReset },
        { provide: SessionService, useValue: sessions },
        {
          provide: PasswordChangedNotifier,
          useValue: passwordChangedNotifier,
        },
      ],
    }).compile();
    service = moduleRef.get(AuthService);
  });

  beforeEach(() => {
    vi.resetAllMocks();
  });

  describe('register', () => {
    const signUp = {
      name: 'Ana Souza',
      email: account.email,
      password: PASSWORD,
      organizationName: 'Acme',
    };

    it('creates the account with a hash of the password, and its organization, then mails the verification link', async () => {
      organizations.createWithOwner.mockResolvedValue(created);

      await expect(service.register(signUp)).resolves.toBe(account);

      const [owner, name] = organizations.createWithOwner.mock.calls[0];
      expect(name).toBe('Acme');
      expect(owner).toMatchObject({ name: 'Ana Souza', email: account.email });
      await expect(
        passwordHasher.verify(PASSWORD, owner.passwordHash),
      ).resolves.toBe(true);
      expect(emailVerification.send).toHaveBeenCalledExactlyOnceWith(account);
    });

    it('CA-01 (005-conta-redesign): names the organization "Minha organização" when the sign-up names none', async () => {
      organizations.createWithOwner.mockResolvedValue(created);
      const { organizationName: _organizationName, ...unnamed } = signUp;

      await service.register(unnamed);

      expect(organizations.createWithOwner).toHaveBeenCalledExactlyOnceWith(
        expect.objectContaining({ name: 'Ana Souza' }),
        'Minha organização',
      );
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
          name: 'Eva',
          email: account.email,
          password: PASSWORD,
          invitationToken: 'invitation',
        }),
      ).resolves.toBe(member);

      const [created, token] = organizations.createFromInvitation.mock.calls[0];
      expect(token).toBe('invitation');
      expect(created.name).toBe('Eva');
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
    it('opens a session of the user, and resolves the account', async () => {
      users.findCredentialsByEmail.mockResolvedValue({
        id: account.id,
        email: account.email,
        passwordHash: await passwordHasher.hash(PASSWORD),
      });
      users.findById.mockResolvedValue(account);

      await expect(service.login(account.email, PASSWORD)).resolves.toBe(
        account,
      );
      expect(signInService.signIn).toHaveBeenCalledWith(account.id, {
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
      expect(signInService.signIn).not.toHaveBeenCalled();
    });
  });

  describe('logout', () => {
    it('ends the session of the request', async () => {
      signInService.signOut.mockResolvedValue(true);

      await service.logout();

      expect(signInService.signOut).toHaveBeenCalledTimes(1);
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

  describe('changePassword', () => {
    const NEW_PASSWORD = 'another long passphrase';
    const rotated = {
      session: { id: 'rotated-session-id' },
      token: 'token',
      cookie: '__Host-sid=token',
    } as Awaited<ReturnType<SignInService['rotateSession']>>;
    let currentHash: string;

    beforeAll(async () => {
      currentHash = await passwordHasher.hash(PASSWORD);
    });

    beforeEach(() => {
      users.findCredentialsById.mockResolvedValue({
        id: account.id,
        email: account.email,
        passwordHash: currentHash,
      });
      users.replacePasswordHash.mockResolvedValue(true);
      signInService.rotateSession.mockResolvedValue(rotated);
      sessions.revokeAll.mockResolvedValue();
    });

    it('checks the current password, stores a hash of the new one over it, tells the account, rotates the session, then ends the others', async () => {
      await service.changePassword(account, PASSWORD, NEW_PASSWORD);

      const [id, readHash, newHash] = users.replacePasswordHash.mock.calls[0]!;
      expect([id, readHash]).toEqual([account.id, currentHash]);
      await expect(passwordHasher.verify(NEW_PASSWORD, newHash)).resolves.toBe(
        true,
      );
      expect(sessions.revokeAll).toHaveBeenCalledWith(account.id, {
        except: 'rotated-session-id',
      });
      expect(passwordChangedNotifier.passwordChanged).toHaveBeenCalledWith(
        account.id,
      );
      const order = (mock: { mock: { invocationCallOrder: number[] } }) =>
        mock.mock.invocationCallOrder[0];
      expect(order(users.replacePasswordHash)).toBeLessThan(
        order(passwordChangedNotifier.passwordChanged)!,
      );
      expect(order(passwordChangedNotifier.passwordChanged)).toBeLessThan(
        order(signInService.rotateSession)!,
      );
      expect(order(signInService.rotateSession)).toBeLessThan(
        order(sessions.revokeAll)!,
      );
    });

    it('rejects a wrong current password, and changes nothing', async () => {
      await expect(
        service.changePassword(account, 'not the password', NEW_PASSWORD),
      ).rejects.toThrow(InvalidPasswordError);

      expect(users.replacePasswordHash).not.toHaveBeenCalled();
      expect(signInService.rotateSession).not.toHaveBeenCalled();
      expect(sessions.revokeAll).not.toHaveBeenCalled();
      expect(passwordChangedNotifier.passwordChanged).not.toHaveBeenCalled();
    });

    it('checks the password against a dummy hash when the account has no credentials, and rejects', async () => {
      users.findCredentialsById.mockResolvedValue(undefined);
      const verify = vi.spyOn(passwordHasher, 'verify');

      await expect(
        service.changePassword(account, PASSWORD, NEW_PASSWORD),
      ).rejects.toThrow(InvalidPasswordError);

      expect(verify).toHaveBeenCalledWith(PASSWORD, undefined);
      expect(users.replacePasswordHash).not.toHaveBeenCalled();
      verify.mockRestore();
    });

    it('rejects when another change replaced the hash meanwhile, and goes no further', async () => {
      users.replacePasswordHash.mockResolvedValue(false);

      await expect(
        service.changePassword(account, PASSWORD, NEW_PASSWORD),
      ).rejects.toThrow(InvalidPasswordError);

      expect(signInService.rotateSession).not.toHaveBeenCalled();
      expect(passwordChangedNotifier.passwordChanged).not.toHaveBeenCalled();
    });

    it('ends every session and tells the account, then answers 401, when the session of the request ended meanwhile', async () => {
      signInService.rotateSession.mockResolvedValue(null);

      await expect(
        service.changePassword(account, PASSWORD, NEW_PASSWORD),
      ).rejects.toThrow(AuthenticationError);

      expect(sessions.revokeAll).toHaveBeenCalledWith(account.id, {
        except: undefined,
      });
      expect(passwordChangedNotifier.passwordChanged).toHaveBeenCalledWith(
        account.id,
      );
    });
  });

  describe('confirmPassword', () => {
    beforeEach(async () => {
      users.findCredentialsById.mockResolvedValue({
        id: account.id,
        email: account.email,
        passwordHash: await passwordHasher.hash(PASSWORD),
      });
    });

    it('resolves for the password of the account', async () => {
      await expect(
        service.confirmPassword(account.id, PASSWORD),
      ).resolves.toBeUndefined();

      expect(users.findCredentialsById).toHaveBeenCalledWith(account.id);
    });

    it('rejects another password', async () => {
      await expect(
        service.confirmPassword(account.id, 'not the password'),
      ).rejects.toThrow(InvalidPasswordError);
    });

    it('checks the password against a dummy hash when the account has no credentials, and rejects', async () => {
      users.findCredentialsById.mockResolvedValue(undefined);
      const verify = vi.spyOn(passwordHasher, 'verify');

      await expect(
        service.confirmPassword(account.id, PASSWORD),
      ).rejects.toThrow(InvalidPasswordError);

      expect(verify).toHaveBeenCalledWith(PASSWORD, undefined);
      verify.mockRestore();
    });
  });
});
