import {
  AuthenticationRegistry,
  type PasswordResetAccount,
  PasswordResetHandler,
  type PasswordResetLink,
} from '@nestjs/authentication';
import { Inject, Injectable } from '@nestjs/common';
import type { ConfigType } from '@nestjs/config';
import { Mailer } from '@nestjs/mail';
import { authConfig } from '../config/auth.config.js';
import { UsersService } from '../users/users.service.js';

// Registers itself as the `passwordReset` handler of `@nestjs/authentication`.
@Injectable()
export class MailPasswordResetHandler extends PasswordResetHandler {
  constructor(
    private readonly users: UsersService,
    private readonly mailer: Mailer,
    @Inject(authConfig.KEY)
    private readonly config: ConfigType<typeof authConfig>,
    registry: AuthenticationRegistry,
  ) {
    super();
    registry.registerHandler('passwordReset', this);
  }

  async findUser(email: string): Promise<PasswordResetAccount | null> {
    return (await this.users.findCredentialsByEmail(email)) ?? null;
  }

  async send(link: PasswordResetLink): Promise<void> {
    await this.mailer.send({
      to: link.email,
      subject: 'Redefina a sua senha',
      template: 'password-reset',
      context: {
        url: link.url,
        expiresInHours: this.config.passwordResetTtlHours,
      },
    });
  }

  updatePassword(userId: string, passwordHash: string): Promise<void> {
    return this.users.setPasswordHash(userId, passwordHash);
  }
}
