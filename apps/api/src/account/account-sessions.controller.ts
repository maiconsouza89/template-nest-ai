import {
  CurrentSession,
  CurrentUser,
  type SessionRecord,
} from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { Controller, Delete, Get, HttpCode, Param } from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiNoContentResponse,
  ApiOkResponse,
} from '@nestjs/swagger';
import type { UserAccount } from '../users/users.service.js';
import {
  type SessionListResponse,
  sessionListResponseSchema,
  toSessionResponse,
} from './account.mapper.js';
import { sessionIdSchema } from './account.schemas.js';
import { AccountSessionsService } from './account-sessions.service.js';

// The sessions of the account, where it is signed in. The session of the
// request is the one of the cookie: its id comes from `@CurrentSession()`.
@Controller('users/me/sessions')
@ApiCookieAuth()
@Can.Anyone()
export class AccountSessionsController {
  constructor(private readonly sessions: AccountSessionsService) {}

  @Get()
  @ApiOkResponse({
    description:
      'The live sessions of the account: the one of the request first, then the others from the latest activity.',
    standardSchema: sessionListResponseSchema,
  })
  async list(
    @CurrentUser() user: UserAccount,
    @CurrentSession() current: SessionRecord,
  ): Promise<SessionListResponse> {
    const sessions = await this.sessions.list(user.id, current.id);
    return {
      items: sessions.map((session) => toSessionResponse(session, current.id)),
    };
  }

  @Delete()
  @HttpCode(204)
  @ApiNoContentResponse({
    description:
      'Every session of the account but the one of the request ended.',
  })
  endOthers(
    @CurrentUser() user: UserAccount,
    @CurrentSession() current: SessionRecord,
  ): Promise<void> {
    return this.sessions.endOthers(user.id, current.id);
  }

  @Delete(':sessionId')
  @HttpCode(204)
  @ApiNoContentResponse({
    description:
      'The session ended: its cookie gets 401 from the next request on.',
  })
  end(
    @CurrentUser() user: UserAccount,
    @CurrentSession() current: SessionRecord,
    @Param('sessionId', { schema: sessionIdSchema }) sessionId: string,
  ): Promise<void> {
    return this.sessions.end(user.id, current.id, sessionId);
  }
}
