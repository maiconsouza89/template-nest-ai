import {
  type AuthenticationEvent,
  AuthenticationEvents,
} from '@nestjs/authentication';
import { Logger } from '@nestjs/common';
import { Mailer } from '@nestjs/mail';
import { Test } from '@nestjs/testing';
import { Subject } from 'rxjs';
import { type UserAccount, UsersService } from '../users/users.service.js';
import { PasswordChangedNotifier } from './password-changed.notifier.js';

const USER_ID = '0198c0de-0000-7000-8000-000000000000';
const account = { id: USER_ID, email: 'ana@example.com' } as UserAccount;

describe('PasswordChangedNotifier', () => {
  let events: Subject<AuthenticationEvent>;
  const users = { findById: vi.fn<UsersService['findById']>() };
  const mailer = { send: vi.fn() };
  let notifier: PasswordChangedNotifier;

  beforeEach(async () => {
    vi.resetAllMocks();
    events = new Subject();
    const moduleRef = await Test.createTestingModule({
      providers: [
        PasswordChangedNotifier,
        {
          provide: AuthenticationEvents,
          useValue: { events$: events.asObservable() },
        },
        { provide: UsersService, useValue: users },
        { provide: Mailer, useValue: mailer },
      ],
    }).compile();
    await moduleRef.init();
    notifier = moduleRef.get(PasswordChangedNotifier);
  });

  // The mails are sent after the event: wait for them.
  const reset = async (userId = USER_ID) => {
    events.next({ type: 'password-reset', userId });
    await notifier.onModuleDestroy();
  };

  it('mails the address of the account, with the time of the change', async () => {
    users.findById.mockResolvedValue(account);

    await reset();

    expect(mailer.send).toHaveBeenCalledWith({
      to: 'ana@example.com',
      subject: 'Sua senha foi alterada',
      template: 'password-changed',
      context: { changedAt: expect.stringMatching(/ \(UTC\)$/) },
    });
  });

  it('mails nothing on the other events', async () => {
    events.next({ type: 'sign-in', userId: USER_ID });
    await notifier.onModuleDestroy();

    expect(users.findById).not.toHaveBeenCalled();
  });

  it('mails nothing for an account that is gone', async () => {
    users.findById.mockResolvedValue(undefined);

    await reset();

    expect(mailer.send).not.toHaveBeenCalled();
  });

  it('mails the account it is told about directly, after a change of its own', async () => {
    users.findById.mockResolvedValue(account);

    notifier.passwordChanged(USER_ID);
    await notifier.onModuleDestroy();

    expect(users.findById).toHaveBeenCalledWith(USER_ID);
    expect(mailer.send).toHaveBeenCalledWith(
      expect.objectContaining({
        to: 'ana@example.com',
        subject: 'Sua senha foi alterada',
        template: 'password-changed',
      }),
    );
  });

  it('logs a mail that fails, with the user, and keeps listening', async () => {
    const error = vi
      .spyOn(Logger.prototype, 'error')
      .mockImplementation(() => {});
    users.findById.mockResolvedValue(account);
    mailer.send.mockRejectedValueOnce(new Error('SMTP is down'));

    await reset();
    await reset();

    expect(error).toHaveBeenCalledWith(
      expect.objectContaining({ userId: USER_ID }),
      'Could not mail that the password was changed',
    );
    expect(mailer.send).toHaveBeenCalledTimes(2);
  });
});
