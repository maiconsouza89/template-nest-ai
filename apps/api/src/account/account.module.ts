import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { AccountPasswordController } from './account-password.controller.js';

// What the signed-in account does with its own security, under `/users/me`.
// It uses `auth`; no feature imports it.
@Module({
  imports: [AuthModule],
  controllers: [AccountPasswordController],
})
export class AccountModule {}
