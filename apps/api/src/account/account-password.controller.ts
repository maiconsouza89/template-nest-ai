import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiCookieAuth, ApiNoContentResponse } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { AuthService } from '../auth/auth.service.js';
import type { UserAccount } from '../users/users.service.js';
import {
  type ChangePasswordInput,
  changePasswordSchema,
} from './account.schemas.js';

// Beside `GET /users/me`, of `users`: a different route, no clash.
@Controller('users/me/password')
@ApiCookieAuth()
export class AccountPasswordController {
  constructor(private readonly auth: AuthService) {}

  @Post()
  @Can.Anyone()
  // Each call costs a password hash, and guesses the current password.
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @HttpCode(204)
  @ApiNoContentResponse({
    description:
      'The password was changed. `Set-Cookie` carries a new cookie for the session of the request, which goes on; every other session of the account ended, and an email tells the account.',
  })
  changePassword(
    @CurrentUser() user: UserAccount,
    @Body({ schema: changePasswordSchema }) body: ChangePasswordInput,
  ): Promise<void> {
    return this.auth.changePassword(
      user,
      body.currentPassword,
      body.newPassword,
    );
  }
}
