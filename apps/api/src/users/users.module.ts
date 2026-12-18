import { Module } from '@nestjs/common';
import { AppStorageModule } from '../storage/storage.module.js';
import { UsersController } from './users.controller.js';
import { UsersPolicy } from './users.policy.js';
import { UsersRepository } from './users.repository.js';
import { UsersService } from './users.service.js';

@Module({
  // The photo of the account, and its URL in the responses.
  imports: [AppStorageModule],
  controllers: [UsersController],
  providers: [UsersService, UsersPolicy, UsersRepository],
  exports: [UsersService],
})
export class UsersModule {}
