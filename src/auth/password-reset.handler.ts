import {
  AuthenticationRegistry,
  type PasswordResetAccount,
  PasswordResetHandler,
  type PasswordResetLink,
} from '@nestjs/authentication';
import { createHash } from 'node:crypto';
import { Inject, Injectable, Logger } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { Mailer } from '@nestjs/mail';
import { authConfig } from '../config/auth.config.js';
import { formatHours } from '../mail/format-hours.js';
import { UsersService } from '../users/users.service.js';
import { DrizzleEmailTokenStore } from './email-token.store.js';

/**
 * The most reset links one account can have waiting, and so the most reset
 * emails it gets in the lifetime of a link, whoever asks and from wherever.
 */
export const MAX_PENDING_PASSWORD_RESETS = 3;

/**
 * What `PasswordResetService` needs from the app: it finds the account of an
 * address, mails the links and stores the new password hash. It registers
 * itself as the `passwordReset` handler of `@nestjs/authentication`; nothing
 * else calls it.
 */
@Injectable()
export class MailPasswordResetHandler extends PasswordResetHandler {
  private readonly logger = new Logger(MailPasswordResetHandler.name);

  constructor(
    private readonly users: UsersService,
    private readonly mailer: Mailer,
    private readonly emailTokens: DrizzleEmailTokenStore,
    @Inject(authConfig.KEY)
    private readonly config: ConfigType<typeof authConfig>,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerHandler('passwordReset', this);
  }

  // Also called when a link is used, so it must find the account whatever
  // the number of links waiting: the cap is applied in `send()`.
  async findUser(email: string): Promise<PasswordResetAccount | null> {
    return (await this.users.findCredentialsByEmail(email)) ?? null;
  }

  /**
   * Mails the link, unless the account already has as many links waiting as
   * it may: the link is then deleted unsent, and the ones mailed before keep
   * working. Anyone can ask for a link for any address, so without this an
   * account could be mailed without end. Counted after the link is saved, so
   * of several requests at once no more than the cap are mailed.
   */
  async send(link: PasswordResetLink): Promise<void> {
    const pending = await this.emailTokens.countPendingEmailTokens(
      link.userId,
      'password-reset',
      new Date(),
    );
    if (pending > MAX_PENDING_PASSWORD_RESETS) {
      await this.emailTokens.consumeEmailToken(
        emailTokenId(link.url),
        'password-reset',
      );
      this.logger.warn('Password reset link not sent: too many pending', {
        userId: link.userId,
      });
      return;
    }
    await this.mailer.send({
      to: link.email,
      subject: 'Redefina a sua senha',
      template: 'password-reset',
      context: {
        url: link.url,
        expiresIn: formatHours(this.config.passwordResetTtlHours),
      },
    });
  }

  updatePassword(userId: string, passwordHash: string): Promise<void> {
    return this.users.setPasswordHash(userId, passwordHash);
  }
}

/**
 * The id under which `@nestjs/authentication` stores the token of a link: the
 * SHA-256 of the token, in base64url. The package does not export it; the
 * e2e suite fails if the format changes.
 */
function emailTokenId(url: string): string {
  const token = new URL(url).searchParams.get('token') ?? '';
  return createHash('sha256').update(token).digest('base64url');
}
