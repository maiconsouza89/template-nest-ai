import { z } from 'zod';
import { INVITATION_ROLES, ORGANIZATION_ROLES } from './organizations.table.js';

export const organizationIdSchema = z.uuid();
export const memberIdSchema = z.uuid();
export const invitationIdSchema = z.uuid();

// The `organizationName` of the sign-up, in `auth.schemas.ts`, has the same rules.
const organizationNameSchema = z.string().trim().min(1).max(100);

export const createOrganizationSchema = z.object({
  name: organizationNameSchema,
});
export type CreateOrganizationInput = z.infer<typeof createOrganizationSchema>;

export const renameOrganizationSchema = z.object({
  name: organizationNameSchema,
});
export type RenameOrganizationInput = z.infer<typeof renameOrganizationSchema>;

export const organizationRoleSchema = z.enum(ORGANIZATION_ROLES);

export const changeMemberRoleSchema = z.object({
  role: organizationRoleSchema,
});
export type ChangeMemberRoleInput = z.infer<typeof changeMemberRoleSchema>;

// The controller rejects the caller's own id: it is a check against the session.
export const transferOwnershipSchema = z.object({
  userId: z.uuid(),
});
export type TransferOwnershipInput = z.infer<typeof transferOwnershipSchema>;

export const invitationRoleSchema = z.enum(INVITATION_ROLES);

// `owner` is not a role of an invitation: 400, whoever invites.
export const createInvitationSchema = z.object({
  email: z.email().max(254),
  role: invitationRoleSchema,
});
export type CreateInvitationInput = z.infer<typeof createInvitationSchema>;

// The token is opaque: the service decides whether it is one. The limit only
// bounds the work of a request.
export const acceptInvitationSchema = z.object({
  token: z.string().min(1).max(512),
});
export type AcceptInvitationInput = z.infer<typeof acceptInvitationSchema>;
