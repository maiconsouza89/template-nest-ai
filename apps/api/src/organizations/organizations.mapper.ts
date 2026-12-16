import { z } from 'zod';
import { personSchema } from '../users/users.mapper.js';
import type {
  InvitationPreview,
  InvitationWithInviter,
} from './organization-invitations.repository.js';
import type { Member, MemberOrganization } from './organizations.repository.js';
import {
  invitationRoleSchema,
  organizationRoleSchema,
} from './organizations.schemas.js';

// The bodies of the responses, as the OpenAPI document shows them (under
// their `id`, in `components.schemas`): the controller declares them with
// `@ApiOkResponse({ standardSchema })`, and the types the mappers return come
// from them, so the two cannot drift.
export const organizationResponseSchema = z
  .object({
    id: z.uuid(),
    name: z.string(),
    role: organizationRoleSchema.describe("The caller's role in it."),
    memberCount: z
      .int()
      .nonnegative()
      .describe('How many members it has, the caller included.'),
    ownerCount: z
      .int()
      .nonnegative()
      .describe('How many of its members are owners.'),
    createdAt: z.iso.datetime(),
    updatedAt: z.iso.datetime(),
  })
  .meta({
    id: 'OrganizationResponse',
    example: {
      id: '0198c0de-0000-7000-8000-000000000010',
      name: 'Acme',
      role: 'owner',
      memberCount: 3,
      ownerCount: 2,
      createdAt: '2026-12-01T12:00:00.000Z',
      updatedAt: '2026-12-01T12:00:00.000Z',
    },
  });
export type OrganizationResponse = z.infer<typeof organizationResponseSchema>;

export const memberResponseSchema = z
  .object({
    userId: z.uuid(),
    email: z.email(),
    name: personSchema.shape.name,
    role: organizationRoleSchema,
    joinedAt: z.iso.datetime().describe('When they joined the organization.'),
  })
  .meta({
    id: 'MemberResponse',
    example: {
      userId: '0198c0de-0000-7000-8000-000000000001',
      email: 'ana@example.com',
      name: 'Ana Souza',
      role: 'admin',
      joinedAt: '2026-12-01T12:00:00.000Z',
    },
  });
export type MemberResponse = z.infer<typeof memberResponseSchema>;

// The token is never in it: it only exists in the email.
export const invitationResponseSchema = z
  .object({
    id: z.uuid(),
    email: z.email(),
    role: invitationRoleSchema,
    invitedBy: personSchema
      .nullable()
      .describe('Who invited; `null` once their account is deleted.'),
    expiresAt: z.iso.datetime(),
  })
  .meta({
    id: 'InvitationResponse',
    example: {
      id: '0198c0de-0000-7000-8000-000000000020',
      email: 'eva@example.com',
      role: 'member',
      invitedBy: {
        id: '0198c0de-0000-7000-8000-000000000001',
        email: 'ana@example.com',
        name: 'Ana Souza',
      },
      expiresAt: '2026-12-22T12:00:00.000Z',
    },
  });
export type InvitationResponse = z.infer<typeof invitationResponseSchema>;

// What the link of an invitation shows, to anyone holding it.
export const invitationPreviewResponseSchema = z
  .object({
    organizationName: z.string(),
    email: z.email().describe('The address invited.'),
    role: invitationRoleSchema,
    expiresAt: z.iso.datetime(),
  })
  .meta({
    id: 'InvitationPreviewResponse',
    example: {
      organizationName: 'Acme',
      email: 'bia@example.com',
      role: 'member',
      expiresAt: '2026-12-08T12:00:00.000Z',
    },
  });
export type InvitationPreviewResponse = z.infer<
  typeof invitationPreviewResponseSchema
>;

// Named fields, so a column added to the tables stays out of the responses
// until it is listed here.
export function toOrganizationResponse(
  organization: MemberOrganization,
): OrganizationResponse {
  return {
    id: organization.id,
    name: organization.name,
    role: organization.role,
    memberCount: organization.memberCount,
    ownerCount: organization.ownerCount,
    createdAt: organization.createdAt.toISOString(),
    updatedAt: organization.updatedAt.toISOString(),
  };
}

export function toMemberResponse(member: Member): MemberResponse {
  return {
    userId: member.userId,
    email: member.email,
    name: member.name,
    role: member.role,
    joinedAt: member.joinedAt.toISOString(),
  };
}

export function toInvitationResponse(
  invitation: InvitationWithInviter,
): InvitationResponse {
  return {
    id: invitation.id,
    email: invitation.email,
    role: invitation.role,
    invitedBy: invitation.inviter && {
      id: invitation.inviter.id,
      email: invitation.inviter.email,
      name: invitation.inviter.name,
    },
    expiresAt: invitation.expiresAt.toISOString(),
  };
}

export function toInvitationPreviewResponse(
  preview: InvitationPreview,
): InvitationPreviewResponse {
  return {
    organizationName: preview.organizationName,
    email: preview.email,
    role: preview.role,
    expiresAt: preview.expiresAt.toISOString(),
  };
}
