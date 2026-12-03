import { z } from 'zod';
import { ORGANIZATION_ROLES } from './organizations.table.js';

export const organizationIdSchema = z.uuid();
export const memberIdSchema = z.uuid();

// The `organizationName` of the sign-up, in `auth.schemas.ts`, has the same rules.
export const renameOrganizationSchema = z.object({
  name: z.string().trim().min(1).max(100),
});
export type RenameOrganizationInput = z.infer<typeof renameOrganizationSchema>;

export const organizationRoleSchema = z.enum(ORGANIZATION_ROLES);

export const changeMemberRoleSchema = z.object({
  role: organizationRoleSchema,
});
export type ChangeMemberRoleInput = z.infer<typeof changeMemberRoleSchema>;
