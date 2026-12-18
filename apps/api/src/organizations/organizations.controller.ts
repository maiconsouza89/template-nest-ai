import { Authenticate, CurrentUser } from '@nestjs/authentication';
import { Can } from '@nestjs/authorization';
import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  Patch,
  Post,
  Put,
  Query,
} from '@nestjs/common';
import {
  ApiCookieAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
} from '@nestjs/swagger';
import { Throttle } from '@nestjs/throttler';
import { z } from 'zod';
import { mapPage, type Page } from '../database/page.js';
import { ValidationException } from '../http/validation.pipe.js';
import {
  type PageQuery,
  pageQuerySchema,
  pageResponseSchema,
} from '../http/pagination.js';
import { ImageStorageService } from '../storage/image-storage.service.js';
import {
  IMAGE_UPLOAD_RATE_LIMIT,
  ImageUpload,
  UploadedImage,
} from '../storage/image-upload.js';
import type { UserAccount } from '../users/users.service.js';
import {
  type InvitationResponse,
  invitationResponseSchema,
  type MemberResponse,
  memberResponseSchema,
  type OrganizationResponse,
  organizationResponseSchema,
  toInvitationResponse,
  toMemberResponse,
  toOrganizationResponse,
} from './organizations.mapper.js';
import {
  type AcceptInvitationInput,
  acceptInvitationSchema,
  type ChangeMemberRoleInput,
  changeMemberRoleSchema,
  type CreateInvitationInput,
  type CreateOrganizationInput,
  createOrganizationSchema,
  createInvitationSchema,
  invitationIdSchema,
  type ListMembersQuery,
  listMembersQuerySchema,
  memberIdSchema,
  organizationIdSchema,
  type RenameOrganizationInput,
  renameOrganizationSchema,
  type TransferOwnershipInput,
  transferOwnershipSchema,
} from './organizations.schemas.js';
import { OrganizationsService } from './organizations.service.js';

// Any signed-in user calls the routes; the service decides, from their
// membership, which organizations they reach (404 otherwise) and what their
// role there lets them do (`OrganizationsPolicy`, 403 otherwise). The routes
// that change something also need a verified email (403 `email_unverified`).
@Controller('organizations')
@ApiCookieAuth()
@Can.Anyone()
export class OrganizationsController {
  constructor(
    private readonly organizations: OrganizationsService,
    private readonly images: ImageStorageService,
  ) {}

  @Get()
  @ApiOkResponse({
    description: 'The organizations the caller is a member of.',
    standardSchema: pageResponseSchema(organizationResponseSchema),
  })
  async list(
    @CurrentUser() user: UserAccount,
    @Query({ schema: pageQuerySchema }) query: PageQuery,
  ): Promise<Page<OrganizationResponse>> {
    return mapPage(await this.organizations.list(user, query), (organization) =>
      toOrganizationResponse(organization, this.images.url),
    );
  }

  @Post()
  @Authenticate({ verifiedEmail: true })
  // Bounds what one account piles up.
  @Throttle({ default: { limit: 10, ttl: 10 * 60_000 } })
  @ApiCreatedResponse({
    description: 'The organization created, with the caller as its owner.',
    standardSchema: organizationResponseSchema,
  })
  async create(
    @CurrentUser() user: UserAccount,
    @Body({ schema: createOrganizationSchema }) body: CreateOrganizationInput,
  ): Promise<OrganizationResponse> {
    return toOrganizationResponse(
      await this.organizations.create(user, body.name),
      this.images.url,
    );
  }

  @Get(':organizationId')
  @ApiOkResponse({
    description: "The organization, with the caller's role in it.",
    standardSchema: organizationResponseSchema,
  })
  async findOne(
    @CurrentUser() user: UserAccount,
    @Param('organizationId', { schema: organizationIdSchema })
    organizationId: string,
  ): Promise<OrganizationResponse> {
    return toOrganizationResponse(
      await this.organizations.findOne(user, organizationId),
      this.images.url,
    );
  }

  @Patch(':organizationId')
  @Authenticate({ verifiedEmail: true })
  @ApiOkResponse({
    description: 'The renamed organization.',
    standardSchema: organizationResponseSchema,
  })
  async rename(
    @CurrentUser() user: UserAccount,
    @Param('organizationId', { schema: organizationIdSchema })
    organizationId: string,
    @Body({ schema: renameOrganizationSchema }) body: RenameOrganizationInput,
  ): Promise<OrganizationResponse> {
    return toOrganizationResponse(
      await this.organizations.rename(user, organizationId, body.name),
      this.images.url,
    );
  }

  @Delete(':organizationId')
  @Authenticate({ verifiedEmail: true })
  @HttpCode(204)
  @ApiNoContentResponse({
    description:
      'The organization was deleted, with its members, tasks and invitations.',
  })
  delete(
    @CurrentUser() user: UserAccount,
    @Param('organizationId', { schema: organizationIdSchema })
    organizationId: string,
  ): Promise<void> {
    return this.organizations.delete(user, organizationId);
  }

  // For an owner or an admin, as the name. Each upload processes an image;
  // the logo and the photo of the account share the limit.
  @Put(':organizationId/logo')
  @Authenticate({ verifiedEmail: true })
  @Throttle(IMAGE_UPLOAD_RATE_LIMIT)
  @ImageUpload()
  @ApiOkResponse({
    description:
      'The organization, with the URL of the new logo. The previous logo is deleted.',
    standardSchema: organizationResponseSchema,
  })
  async setLogo(
    @CurrentUser() user: UserAccount,
    @Param('organizationId', { schema: organizationIdSchema })
    organizationId: string,
    @UploadedImage() image: Buffer,
  ): Promise<OrganizationResponse> {
    return toOrganizationResponse(
      await this.organizations.setLogo(user, organizationId, image),
      this.images.url,
    );
  }

  @Delete(':organizationId/logo')
  @Authenticate({ verifiedEmail: true })
  @HttpCode(204)
  @ApiNoContentResponse({
    description: 'The logo is deleted, or there was none.',
  })
  async removeLogo(
    @CurrentUser() user: UserAccount,
    @Param('organizationId', { schema: organizationIdSchema })
    organizationId: string,
  ): Promise<void> {
    await this.organizations.removeLogo(user, organizationId);
  }

  @Post(':organizationId/transfer')
  @Authenticate({ verifiedEmail: true })
  @HttpCode(200)
  @ApiOkResponse({
    description:
      "The organization, with the caller's new role: admin. The member is now an owner.",
    standardSchema: organizationResponseSchema,
  })
  async transferOwnership(
    @CurrentUser() user: UserAccount,
    @Param('organizationId', { schema: organizationIdSchema })
    organizationId: string,
    @Body({ schema: transferOwnershipSchema }) body: TransferOwnershipInput,
  ): Promise<OrganizationResponse> {
    // Of the request, against the session: the service never sees it.
    if (body.userId === user.id) {
      throw new ValidationException([
        {
          path: 'userId',
          message: 'The ownership goes to another member.',
        },
      ]);
    }
    return toOrganizationResponse(
      await this.organizations.transferOwnership(
        user,
        organizationId,
        body.userId,
      ),
      this.images.url,
    );
  }

  @Get(':organizationId/members')
  @ApiOkResponse({
    description: 'The members of the organization.',
    // The cursor is opaque: not the id of the last member.
    standardSchema: pageResponseSchema(memberResponseSchema, z.string()),
  })
  async listMembers(
    @CurrentUser() user: UserAccount,
    @Param('organizationId', { schema: organizationIdSchema })
    organizationId: string,
    @Query({ schema: listMembersQuerySchema })
    { cursor, ...query }: ListMembersQuery,
  ): Promise<Page<MemberResponse>> {
    return mapPage(
      await this.organizations.listMembers(user, organizationId, {
        ...query,
        after: cursor,
      }),
      (member) => toMemberResponse(member, this.images.url),
    );
  }

  @Patch(':organizationId/members/:userId')
  @Authenticate({ verifiedEmail: true })
  @ApiOkResponse({
    description: 'The member, with their new role.',
    standardSchema: memberResponseSchema,
  })
  async changeMemberRole(
    @CurrentUser() user: UserAccount,
    @Param('organizationId', { schema: organizationIdSchema })
    organizationId: string,
    @Param('userId', { schema: memberIdSchema }) userId: string,
    @Body({ schema: changeMemberRoleSchema }) body: ChangeMemberRoleInput,
  ): Promise<MemberResponse> {
    return toMemberResponse(
      await this.organizations.changeMemberRole(
        user,
        organizationId,
        userId,
        body.role,
      ),
      this.images.url,
    );
  }

  @Delete(':organizationId/members/:userId')
  @Authenticate({ verifiedEmail: true })
  @HttpCode(204)
  @ApiNoContentResponse({ description: 'The member was removed.' })
  removeMember(
    @CurrentUser() user: UserAccount,
    @Param('organizationId', { schema: organizationIdSchema })
    organizationId: string,
    @Param('userId', { schema: memberIdSchema }) userId: string,
  ): Promise<void> {
    return this.organizations.removeMember(user, organizationId, userId);
  }

  @Delete(':organizationId/membership')
  @HttpCode(204)
  @ApiNoContentResponse({ description: 'The caller left the organization.' })
  leave(
    @CurrentUser() user: UserAccount,
    @Param('organizationId', { schema: organizationIdSchema })
    organizationId: string,
  ): Promise<void> {
    return this.organizations.leave(user, organizationId);
  }

  @Post(':organizationId/invitations')
  @Authenticate({ verifiedEmail: true })
  // Each call sends an email, to whatever address the caller types.
  @Throttle({ default: { limit: 10, ttl: 10 * 60_000 } })
  @ApiCreatedResponse({
    description: 'The invitation; its link went to the email.',
    standardSchema: invitationResponseSchema,
  })
  async invite(
    @CurrentUser() user: UserAccount,
    @Param('organizationId', { schema: organizationIdSchema })
    organizationId: string,
    @Body({ schema: createInvitationSchema }) body: CreateInvitationInput,
  ): Promise<InvitationResponse> {
    return toInvitationResponse(
      await this.organizations.invite(
        user,
        organizationId,
        body.email,
        body.role,
      ),
      this.images.url,
    );
  }

  @Get(':organizationId/invitations')
  @ApiOkResponse({
    description: 'The pending invitations of the organization.',
    standardSchema: pageResponseSchema(invitationResponseSchema),
  })
  async listInvitations(
    @CurrentUser() user: UserAccount,
    @Param('organizationId', { schema: organizationIdSchema })
    organizationId: string,
    @Query({ schema: pageQuerySchema }) query: PageQuery,
  ): Promise<Page<InvitationResponse>> {
    return mapPage(
      await this.organizations.listInvitations(user, organizationId, query),
      (invitation) => toInvitationResponse(invitation, this.images.url),
    );
  }

  @Delete(':organizationId/invitations/:invitationId')
  @Authenticate({ verifiedEmail: true })
  @HttpCode(204)
  @ApiNoContentResponse({ description: 'The invitation was cancelled.' })
  cancelInvitation(
    @CurrentUser() user: UserAccount,
    @Param('organizationId', { schema: organizationIdSchema })
    organizationId: string,
    @Param('invitationId', { schema: invitationIdSchema })
    invitationId: string,
  ): Promise<void> {
    return this.organizations.cancelInvitation(
      user,
      organizationId,
      invitationId,
    );
  }

  // A POST, never a GET: mail scanners and link previews follow the links of
  // an email. No verified email needed: accepting proves it.
  @Post('invitations/accept')
  @HttpCode(200)
  @ApiOkResponse({
    description: 'The organization joined, with the role in it.',
    standardSchema: organizationResponseSchema,
  })
  async acceptInvitation(
    @CurrentUser() user: UserAccount,
    @Body({ schema: acceptInvitationSchema }) body: AcceptInvitationInput,
  ): Promise<OrganizationResponse> {
    return toOrganizationResponse(
      await this.organizations.acceptInvitation(user, body.token),
      this.images.url,
    );
  }
}
