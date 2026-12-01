import { Module } from '@nestjs/common';
import { UsersController } from './users.controller.js';
import { UsersPolicy } from './users.policy.js';
import {
  DrizzleUsersRepository,
  USERS_REPOSITORY,
} from './users.repository.js';
import { UsersService } from './users.service.js';

@Module({
  controllers: [UsersController],
  providers: [
    UsersService,
    UsersPolicy,
    { provide: USERS_REPOSITORY, useClass: DrizzleUsersRepository },
  ],
  exports: [UsersService],
})
export class UsersModule {}
