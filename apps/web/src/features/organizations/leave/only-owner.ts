import type { Organization } from '../organization';

/**
 * Whether the account is the only owner of the organization: the API
 * refuses its leaving, so the page tells it before. From the role and the
 * count of the organization, without reading its members.
 */
export const isOnlyOwner = ({
  role,
  ownerCount,
}: Pick<Organization, 'role' | 'ownerCount'>) =>
  role === 'owner' && ownerCount === 1;
