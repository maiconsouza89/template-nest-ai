import { Module } from '@nestjs/common';
import { TasksController } from './tasks.controller.js';
import { TasksPolicy } from './tasks.policy.js';
import {
  DrizzleTasksRepository,
  TASKS_REPOSITORY,
} from './tasks.repository.js';
import { TasksService } from './tasks.service.js';

@Module({
  controllers: [TasksController],
  providers: [
    TasksService,
    TasksPolicy,
    { provide: TASKS_REPOSITORY, useClass: DrizzleTasksRepository },
  ],
})
export class TasksModule {}
