import { SignInService } from '@nestjs/authentication';
import { Logger } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { InvalidPasswordError } from '../auth/auth.errors.js';
import { AuthService } from '../auth/auth.service.js';
import { SoleOwnerError } from '../organizations/organizations.errors.js';
import { OrganizationsService } from '../organizations/organizations.service.js';
import { ImageStorageService } from '../storage/image-storage.service.js';
import { type UserAccount, UsersService } from '../users/users.service.js';
import { AccountDeletedMailer } from './account-deleted.mailer.js';
import { AccountService } from './account.service.js';

// `@Transactional()` needs the plugin of a database module; the transaction
// itself is tested in the e2e tests.
vi.mock('@nestjs-cls/transactional', async (importOriginal) => ({
  ...(await importOriginal<typeof import('@nestjs-cls/transactional')>()),
  Transactional: () => () => {},
}));

const PASSWORD = 'correct horse battery';
const account = {
  id: '0198c0de-0000-7000-8000-000000000000',
  email: 'ana@example.com',
} as UserAccount;

describe('AccountService', () => {
  const auth = { confirmPassword: vi.fn<AuthService['confirmPassword']>() };
  const organizations = {
    deletionPreview: vi.fn<OrganizationsService['deletionPreview']>(),
    leaveAllForDeletion: vi.fn<OrganizationsService['leaveAllForDeletion']>(),
  };
  const users = { delete: vi.fn<UsersService['delete']>() };
  const signInService = {
    signOutEverywhere: vi.fn<SignInService['signOutEverywhere']>(),
  };
  const mailer = { send: vi.fn<AccountDeletedMailer['send']>() };
  const images = { discard: vi.fn<ImageStorageService['discard']>() };
  let service: AccountService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({
      providers: [
        AccountService,
        { provide: AuthService, useValue: auth },
        { provide: OrganizationsService, useValue: organizations },
        { provide: UsersService, useValue: users },
        { provide: SignInService, useValue: signInService },
        { provide: AccountDeletedMailer, useValue: mailer },
        { provide: ImageStorageService, useValue: images },
      ],
    }).compile();
    service = moduleRef.get(AccountService);
  });

  beforeEach(() => {
    vi.resetAllMocks();
    auth.confirmPassword.mockResolvedValue();
    organizations.leaveAllForDeletion.mockResolvedValue([
      { name: 'Solo', logoKey: 'logos/solo.webp' },
      { name: 'Bare', logoKey: null },
    ]);
    users.delete.mockResolvedValue({ photoKey: 'photos/ana.webp' });
    signInService.signOutEverywhere.mockResolvedValue();
    mailer.send.mockResolvedValue();
    images.discard.mockResolvedValue();
  });

  describe('delete', () => {
    it('leaves the organizations, deletes the account and ends its sessions, then mails the names of the organizations deleted', async () => {
      await service.delete(account, PASSWORD);

      expect(auth.confirmPassword).toHaveBeenCalledWith(account.id, PASSWORD);
      expect(organizations.leaveAllForDeletion).toHaveBeenCalledWith(account);
      expect(users.delete).toHaveBeenCalledWith(account.id);
      expect(signInService.signOutEverywhere).toHaveBeenCalledWith(account.id);
      expect(mailer.send).toHaveBeenCalledWith({
        to: 'ana@example.com',
        deletedOrganizations: ['Solo', 'Bare'],
      });
      const order = (mock: { mock: { invocationCallOrder: number[] } }) =>
        mock.mock.invocationCallOrder[0]!;
      expect(order(auth.confirmPassword)).toBeLessThan(
        order(organizations.leaveAllForDeletion),
      );
      expect(order(organizations.leaveAllForDeletion)).toBeLessThan(
        order(users.delete),
      );
      expect(order(signInService.signOutEverywhere)).toBeLessThan(
        order(mailer.send),
      );
    });

    it('CA-26: deletes the file of the photo of the row deleted and those of the logos of the organizations deleted, after the writes', async () => {
      // The session's copy of the account, older than the row.
      await service.delete(
        { ...account, photoKey: 'photos/stale.webp' },
        PASSWORD,
      );

      expect(images.discard).toHaveBeenCalledExactlyOnceWith([
        'photos/ana.webp',
        'logos/solo.webp',
        null,
      ]);
      const order = (mock: { mock: { invocationCallOrder: number[] } }) =>
        mock.mock.invocationCallOrder[0]!;
      expect(order(signInService.signOutEverywhere)).toBeLessThan(
        order(images.discard),
      );
    });

    it('mails even when a file is not deleted, and deletes the files even when the mail fails', async () => {
      const log = vi
        .spyOn(Logger.prototype, 'error')
        .mockImplementation(() => {});
      mailer.send.mockRejectedValue(new Error('SMTP down'));

      await expect(service.delete(account, PASSWORD)).resolves.toBeUndefined();

      expect(images.discard).toHaveBeenCalledOnce();
      expect(mailer.send).toHaveBeenCalledOnce();
      log.mockRestore();
    });

    it('deletes no file when the account is gone already', async () => {
      users.delete.mockResolvedValue(undefined);

      await expect(service.delete(account, PASSWORD)).rejects.toThrow();

      expect(images.discard).not.toHaveBeenCalled();
      expect(mailer.send).not.toHaveBeenCalled();
    });

    it('writes nothing and mails nothing for a wrong password', async () => {
      auth.confirmPassword.mockRejectedValue(new InvalidPasswordError());

      await expect(service.delete(account, 'wrong')).rejects.toThrow(
        InvalidPasswordError,
      );

      expect(organizations.leaveAllForDeletion).not.toHaveBeenCalled();
      expect(users.delete).not.toHaveBeenCalled();
      expect(signInService.signOutEverywhere).not.toHaveBeenCalled();
      expect(mailer.send).not.toHaveBeenCalled();
    });

    it('deletes nothing and mails nothing when an organization blocks it', async () => {
      organizations.leaveAllForDeletion.mockRejectedValue(new SoleOwnerError());

      await expect(service.delete(account, PASSWORD)).rejects.toThrow(
        SoleOwnerError,
      );

      expect(users.delete).not.toHaveBeenCalled();
      expect(mailer.send).not.toHaveBeenCalled();
      expect(images.discard).not.toHaveBeenCalled();
    });

    it('logs a failure to mail, with the id and not the email, and resolves', async () => {
      const error = new Error('SMTP down');
      mailer.send.mockRejectedValue(error);
      const log = vi
        .spyOn(Logger.prototype, 'error')
        .mockImplementation(() => {});

      await expect(service.delete(account, PASSWORD)).resolves.toBeUndefined();

      expect(log).toHaveBeenCalledWith(
        { err: error, userId: account.id },
        'Could not mail that the account was deleted',
      );
      log.mockRestore();
    });
  });

  it('previews through the organizations', async () => {
    const preview = { blocking: [], toDelete: [{ id: 'x', name: 'Solo' }] };
    organizations.deletionPreview.mockResolvedValue(preview);

    await expect(service.deletionPreview(account)).resolves.toBe(preview);
  });
});
