import { AuthenticationEvents } from '@nestjs/authentication';
import {
  Injectable,
  Logger,
  type OnModuleDestroy,
  type OnModuleInit,
} from '@nestjs/common';
import { Mailer } from '@nestjs/mail';
import { filter } from 'rxjs';
import { UsersService } from '../users/users.service.js';

const changedAtFormat = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'long',
  timeStyle: 'short',
  timeZone: 'UTC',
});

/**
 * Mails "Sua senha foi alterada" after a new password: set by a reset link,
 * on the `password-reset` event of `@nestjs/authentication`, or by the
 * account itself, through `passwordChanged()`. The mail is sent after the
 * change answered: a failure is logged, and the new password stays.
 */
@Injectable()
export class PasswordChangedNotifier implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PasswordChangedNotifier.name);
  private readonly inFlight = new Set<Promise<void>>();

  constructor(
    private readonly events: AuthenticationEvents,
    private readonly users: UsersService,
    private readonly mailer: Mailer,
  ) {}

  onModuleInit(): void {
    // `AuthenticationEvents` completes the stream on shutdown.
    this.events.events$
      .pipe(filter((event) => event.type === 'password-reset'))
      .subscribe(({ userId }) => this.passwordChanged(userId));
  }

  /** Mails the account, without waiting for the mail: it returns at once. */
  passwordChanged(userId: string): void {
    const work = this.notify(userId).catch((error: unknown) =>
      this.logger.error(
        { err: error, userId },
        'Could not mail that the password was changed',
      ),
    );
    this.inFlight.add(work);
    void work.finally(() => this.inFlight.delete(work));
  }

  /** Waits for the mails still being sent, so a shutdown does not drop them. */
  async onModuleDestroy(): Promise<void> {
    await Promise.all(this.inFlight);
  }

  private async notify(userId: string): Promise<void> {
    const changedAt = new Date();
    const user = await this.users.findById(userId);
    if (!user) return;
    await this.mailer.send({
      to: user.email,
      subject: 'Sua senha foi alterada',
      template: 'password-changed',
      context: { changedAt: `${changedAtFormat.format(changedAt)} (UTC)` },
    });
  }
}
