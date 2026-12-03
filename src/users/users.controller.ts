import { CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import { Controller, Get, Query } from '@nestjs/common';
import { ApiBearerAuth } from '@nestjs/swagger';
import { mapPage, type Page } from '../database/page.js';
import { type PageQuery, pageQuerySchema } from '../http/pagination.js';
import { toUserResponse, type UserResponse } from './users.mapper.js';
import { UsersPolicy } from './users.policy.js';
import { type UserAccount, UsersService } from './users.service.js';

@Controller('users')
@ApiBearerAuth()
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get('me')
  @Can.Anyone()
  me(@CurrentUser() user: UserAccount): UserResponse {
    return toUserResponse(user);
  }

  @Get()
  @Can(UsersPolicy, 'list')
  async list(
    @Query({ schema: pageQuerySchema }) query: PageQuery,
  ): Promise<Page<UserResponse>> {
    return mapPage(await this.users.list(query), toUserResponse);
  }
}
