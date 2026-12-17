import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { Body, Controller, Delete, Get, HttpCode } from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiNoContentResponse,
  ApiOkResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import type { UserAccount } from '../users/users.service.js';
import {
  type AccountDeletionPreviewResponse,
  accountDeletionPreviewResponseSchema,
  toAccountDeletionPreviewResponse,
} from './account.mapper.js';
import {
  type DeleteAccountInput,
  deleteAccountSchema,
} from './account.schemas.js';
import { AccountService } from './account.service.js';

// Beside `GET` and `PATCH /users/me`, of `users`: other methods and paths,
// no clash.
@Controller('users/me')
@ApiCookieAuth()
export class AccountDeletionController {
  constructor(private readonly account: AccountService) {}

  @Get('deletion')
  @Can.Anyone()
  @ApiOkResponse({
    description:
      'What deleting the account would do to its organizations. Read again before deleting: it may have changed.',
    standardSchema: accountDeletionPreviewResponseSchema,
  })
  async deletionPreview(
    @CurrentUser() user: UserAccount,
  ): Promise<AccountDeletionPreviewResponse> {
    return toAccountDeletionPreviewResponse(
      await this.account.deletionPreview(user),
    );
  }

  @Delete()
  @Can.Anyone()
  // Each call costs a password hash, and guesses the password.
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @HttpCode(204)
  @ApiNoContentResponse({
    description:
      'The account was deleted: the organizations it was the only member of went with it, it left the others, and the invitations it sent stay, with no inviter. Every session of it ended, and `Set-Cookie` clears the cookie. An email tells the address. A 409 `sole_owner` when it is the only owner of an organization with other members: read `GET /users/me/deletion` for which.',
  })
  delete(
    @CurrentUser() user: UserAccount,
    @Body({ schema: deleteAccountSchema }) body: DeleteAccountInput,
  ): Promise<void> {
    return this.account.delete(user, body.password);
  }
}
