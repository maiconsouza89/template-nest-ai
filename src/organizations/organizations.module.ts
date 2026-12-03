import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module.js';
import { OrganizationsController } from './organizations.controller.js';
import { OrganizationsPolicy } from './organizations.policy.js';
import { OrganizationsRepository } from './organizations.repository.js';
import { OrganizationsService } from './organizations.service.js';

@Module({
  imports: [UsersModule],
  controllers: [OrganizationsController],
  providers: [
    OrganizationsService,
    OrganizationsPolicy,
    OrganizationsRepository,
  ],
  // `AuthModule` creates the organization of the sign-up through it.
  exports: [OrganizationsService],
})
export class OrganizationsModule {}
