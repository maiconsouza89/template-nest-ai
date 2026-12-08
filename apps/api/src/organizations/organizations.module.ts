import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module.js';
import { InvitationPreviewController } from './invitation-preview.controller.js';
import { OrganizationInvitationMailer } from './organization-invitation.mailer.js';
import { OrganizationInvitationsRepository } from './organization-invitations.repository.js';
import { OrganizationsController } from './organizations.controller.js';
import { OrganizationsPolicy } from './organizations.policy.js';
import { OrganizationsRepository } from './organizations.repository.js';
import { OrganizationsService } from './organizations.service.js';

@Module({
  imports: [UsersModule],
  controllers: [OrganizationsController, InvitationPreviewController],
  providers: [
    OrganizationsService,
    OrganizationsPolicy,
    OrganizationsRepository,
    OrganizationInvitationsRepository,
    OrganizationInvitationMailer,
  ],
  // `AuthModule` creates the organization of the sign-up through it, and its
  // cleanup job deletes the expired invitations.
  exports: [OrganizationsService],
})
export class OrganizationsModule {}
