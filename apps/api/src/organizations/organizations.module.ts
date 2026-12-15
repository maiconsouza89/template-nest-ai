import { Module } from '@nestjs/common';
import { UsersModule } from '../users/users.module.js';
import { InvitationPreviewController } from './invitation-preview.controller.js';
import { OrganizationInvitationMailer } from './organization-invitation.mailer.js';
import { OrganizationMembershipMailer } from './organization-membership.mailer.js';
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
    OrganizationMembershipMailer,
  ],
  // `AuthModule` signs up through it, with an organization or from an
  // invitation, and its cleanup job deletes the expired invitations.
  exports: [OrganizationsService],
})
export class OrganizationsModule {}
