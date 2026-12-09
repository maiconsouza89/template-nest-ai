import type { components } from '@/lib/api/schema';

/** An organization, with the role in it of the account that asked. */
export type Organization = components['schemas']['OrganizationResponse'];

export type OrganizationRole = Organization['role'];

const ROLE_LABELS: Record<OrganizationRole, string> = {
  owner: 'proprietário',
  admin: 'administrador',
  member: 'membro',
};

/** A role in an organization, as the pages show it. */
export const roleLabel = (role: OrganizationRole) => ROLE_LABELS[role];
