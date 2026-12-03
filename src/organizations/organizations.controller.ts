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
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiNoContentResponse,
  ApiOkResponse,
} from '@nestjs/swagger';
import { mapPage, type Page } from '../database/page.js';
import {
  type PageQuery,
  pageQuerySchema,
  pageResponseSchema,
} from '../http/pagination.js';
import type { UserAccount } from '../users/users.service.js';
import {
  type MemberResponse,
  memberResponseSchema,
  type OrganizationResponse,
  organizationResponseSchema,
  toMemberResponse,
  toOrganizationResponse,
} from './organizations.mapper.js';
import {
  type ChangeMemberRoleInput,
  changeMemberRoleSchema,
  memberIdSchema,
  organizationIdSchema,
  type RenameOrganizationInput,
  renameOrganizationSchema,
} from './organizations.schemas.js';
import { OrganizationsService } from './organizations.service.js';

// Any signed-in user calls the routes; the service decides, from their
// membership, which organizations they reach (404 otherwise) and what their
// role there lets them do (`OrganizationsPolicy`, 403 otherwise). The routes
// that change something also need a verified email (403 `email_unverified`).
@Controller('organizations')
@ApiBearerAuth()
@Can.Anyone()
export class OrganizationsController {
  constructor(private readonly organizations: OrganizationsService) {}

  @Get()
  @ApiOkResponse({
    description: 'The organizations the caller is a member of.',
    standardSchema: pageResponseSchema(organizationResponseSchema),
  })
  async list(
    @CurrentUser() user: UserAccount,
    @Query({ schema: pageQuerySchema }) query: PageQuery,
  ): Promise<Page<OrganizationResponse>> {
    return mapPage(
      await this.organizations.list(user, query),
      toOrganizationResponse,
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
    );
  }

  @Get(':organizationId/members')
  @ApiOkResponse({
    description: 'The members of the organization.',
    standardSchema: pageResponseSchema(memberResponseSchema),
  })
  async listMembers(
    @CurrentUser() user: UserAccount,
    @Param('organizationId', { schema: organizationIdSchema })
    organizationId: string,
    @Query({ schema: pageQuerySchema }) query: PageQuery,
  ): Promise<Page<MemberResponse>> {
    return mapPage(
      await this.organizations.listMembers(user, organizationId, query),
      toMemberResponse,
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
}
