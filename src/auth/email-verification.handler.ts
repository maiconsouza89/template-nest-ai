import {
  AuthenticationRegistry,
  EmailVerificationHandler,
  type EmailVerificationLink,
} from '@nestjs/authentication';
import { Inject, Injectable } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { Mailer } from '@nestjs/mail';
import { authConfig } from '../config/auth.config.js';
import { formatHours } from '../mail/format-hours.js';
import { UsersService } from '../users/users.service.js';

/**
 * What `EmailVerificationService` needs from the app: it mails the links and
 * records a verified address. It registers itself as the `emailVerification`
 * handler of `@nestjs/authentication`; nothing else calls it.
 */
@Injectable()
export class MailEmailVerificationHandler extends EmailVerificationHandler {
  constructor(
    private readonly users: UsersService,
    private readonly mailer: Mailer,
    @Inject(authConfig.KEY)
    private readonly config: ConfigType<typeof authConfig>,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerHandler('emailVerification', this);
  }

  async send(link: EmailVerificationLink): Promise<void> {
    await this.mailer.send({
      to: link.email,
      subject: 'Confirme o seu email',
      template: 'email-verification',
      context: {
        url: link.url,
        expiresIn: formatHours(this.config.emailVerificationTtlHours),
      },
    });
  }

  /** `false` when the user is gone or the address is no longer theirs. */
  markVerified(userId: string, email: string): Promise<boolean> {
    return this.users.markEmailVerified(userId, email);
  }
}
