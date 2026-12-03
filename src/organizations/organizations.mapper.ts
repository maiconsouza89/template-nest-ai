import type { Member, MemberOrganization } from './organizations.repository.js';
import type { OrganizationRole } from './organizations.table.js';

export interface OrganizationResponse {
  id: string;
  name: string;
  /** The caller's role in the organization. */
  role: OrganizationRole;
  createdAt: Date;
  updatedAt: Date;
}

export interface MemberResponse {
  userId: string;
  email: string;
  role: OrganizationRole;
  joinedAt: Date;
}

// Named fields, so a column added to the tables stays out of the responses
// until it is listed here.
export function toOrganizationResponse(
  organization: MemberOrganization,
): OrganizationResponse {
  return {
    id: organization.id,
    name: organization.name,
    role: organization.role,
    createdAt: organization.createdAt,
    updatedAt: organization.updatedAt,
  };
}

export function toMemberResponse(member: Member): MemberResponse {
  return {
    userId: member.userId,
    email: member.email,
    role: member.role,
    joinedAt: member.joinedAt,
  };
}
