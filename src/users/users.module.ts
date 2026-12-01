import { Module } from '@nestjs/common';
import {
  DrizzleUsersRepository,
  USERS_REPOSITORY,
} from './users.repository.js';
import { UsersService } from './users.service.js';

@Module({
  providers: [
    UsersService,
    { provide: USERS_REPOSITORY, useClass: DrizzleUsersRepository },
  ],
  exports: [UsersService],
})
export class UsersModule {}
