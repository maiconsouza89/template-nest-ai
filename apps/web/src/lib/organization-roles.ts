/**
 * The role of an account in an organization, as the API answers it. Spelled
 * out: only a feature and the session read the schema of the API, and the
 * session maps the answer to it, which `tsc` checks.
 */
export type OrganizationRole = 'owner' | 'admin' | 'member';

/**
 * Whether the role may invite to the organization, and list and cancel its
 * pending invitations: the mirror of the `OrganizationsPolicy` of the API,
 * which still decides. Only to choose what to show. In `lib`, for every
 * feature that offers to invite: a feature does not import another.
 */
export const canInvite = (role: OrganizationRole) =>
  role === 'owner' || role === 'admin';
