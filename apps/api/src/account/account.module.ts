import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { OrganizationsModule } from '../organizations/organizations.module.js';
import { UsersModule } from '../users/users.module.js';
import { AccountDeletedMailer } from './account-deleted.mailer.js';
import { AccountDeletionController } from './account-deletion.controller.js';
import { AccountPasswordController } from './account-password.controller.js';
import { AccountSessionsController } from './account-sessions.controller.js';
import { AccountSessionsService } from './account-sessions.service.js';
import { AccountService } from './account.service.js';

// What the signed-in account does with its own security, under `/users/me`.
// It uses `auth`, `organizations` and `users`; no feature imports it.
@Module({
  imports: [AuthModule, OrganizationsModule, UsersModule],
  controllers: [
    AccountPasswordController,
    AccountSessionsController,
    AccountDeletionController,
  ],
  providers: [AccountSessionsService, AccountService, AccountDeletedMailer],
})
export class AccountModule {}
