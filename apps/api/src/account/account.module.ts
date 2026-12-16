import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { AccountPasswordController } from './account-password.controller.js';
import { AccountSessionsController } from './account-sessions.controller.js';
import { AccountSessionsService } from './account-sessions.service.js';

// What the signed-in account does with its own security, under `/users/me`.
// It uses `auth`; no feature imports it.
@Module({
  imports: [AuthModule],
  controllers: [AccountPasswordController, AccountSessionsController],
  providers: [AccountSessionsService],
})
export class AccountModule {}
