import { Module } from '@nestjs/common';
import { AppStorageModule } from '../storage/storage.module.js';
import { OrganizationsModule } from '../organizations/organizations.module.js';
import { TasksController } from './tasks.controller.js';
import { TasksRepository } from './tasks.repository.js';
import { TasksService } from './tasks.service.js';

@Module({
  // For the membership of the caller in the organization of the tasks.
  // `AppStorageModule` for the URL of the photos of the author and the
  // assignee.
  imports: [OrganizationsModule, AppStorageModule],
  controllers: [TasksController],
  providers: [TasksService, TasksRepository],
})
export class TasksModule {}
