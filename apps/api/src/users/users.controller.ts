import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { Body, Controller, Get, Patch, Query } from '@nestjs/common';
import { ApiCookieAuth, ApiOkResponse } from '@nestjs/swagger';
import { mapPage, type Page } from '../database/page.js';
import {
  type PageQuery,
  pageQuerySchema,
  pageResponseSchema,
} from '../http/pagination.js';
import {
  toUserResponse,
  type UserResponse,
  userResponseSchema,
} from './users.mapper.js';
import { UsersPolicy } from './users.policy.js';
import { type UpdateMeInput, updateMeSchema } from './users.schemas.js';
import { type UserAccount, UsersService } from './users.service.js';

@Controller('users')
@ApiCookieAuth()
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get('me')
  @Can.Anyone()
  @ApiOkResponse({
    description: "The caller's account.",
    standardSchema: userResponseSchema,
  })
  me(@CurrentUser() user: UserAccount): UserResponse {
    return toUserResponse(user);
  }

  // Any account, its email verified or not: the name is its own.
  @Patch('me')
  @Can.Anyone()
  @ApiOkResponse({
    description: "The caller's account, with the name sent, trimmed.",
    standardSchema: userResponseSchema,
  })
  async updateMe(
    @CurrentUser() user: UserAccount,
    @Body({ schema: updateMeSchema }) body: UpdateMeInput,
  ): Promise<UserResponse> {
    return toUserResponse(await this.users.rename(user.id, body.name));
  }

  @Get()
  @Can(UsersPolicy, 'list')
  @ApiOkResponse({
    description: 'Every account; only for a system `admin`.',
    standardSchema: pageResponseSchema(userResponseSchema),
  })
  async list(
    @Query({ schema: pageQuerySchema }) query: PageQuery,
  ): Promise<Page<UserResponse>> {
    return mapPage(await this.users.list(query), toUserResponse);
  }
}
