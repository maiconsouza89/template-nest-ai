import { Public } from '@nestjs/authentication';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { ApiOkResponse } from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import {
  type InvitationPreviewResponse,
  invitationPreviewResponseSchema,
  toInvitationPreviewResponse,
} from './organizations.mapper.js';
import {
  type AcceptInvitationInput,
  acceptInvitationSchema,
} from './organizations.schemas.js';
import { OrganizationsService } from './organizations.service.js';

// The one public route of the organizations, apart from `OrganizationsController`,
// whose routes all ask for the session cookie (`@ApiCookieAuth()` on the class).
@Controller('organizations/invitations')
export class InvitationPreviewController {
  constructor(private readonly organizations: OrganizationsService) {}

  // What the link shows before the invitee signs in: a POST for the same
  // reason as the acceptance, so a link scanner does not call it. It spends
  // nothing, so its own limit keeps anyone from trying tokens in bulk.
  @Public()
  @Throttle({ default: { limit: 10, ttl: 60_000 } })
  @Post('preview')
  @HttpCode(200)
  @ApiOkResponse({
    description:
      'The organization, the email and the role of the invitation, still pending.',
    standardSchema: invitationPreviewResponseSchema,
  })
  async preview(
    @Body({ schema: acceptInvitationSchema }) body: AcceptInvitationInput,
  ): Promise<InvitationPreviewResponse> {
    return toInvitationPreviewResponse(
      await this.organizations.previewInvitation(body.token),
    );
  }
}
