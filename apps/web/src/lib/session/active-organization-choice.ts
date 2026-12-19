import type { OrganizationRole } from '../organization-roles';

/** An organization of the account, as the header and the dialog show it. */
export interface ActiveOrganization {
  id: string;
  name: string;
  /** The URL of its logo, `null` without one. */
  logoUrl: string | null;
  /** The role in it of the account. */
  role: OrganizationRole;
}

/** What the organizations of the account and the cookie say of the active one. */
export type ActiveOrganizationChoice =
  | {
      status: 'active';
      organization: ActiveOrganization;
      organizations: ActiveOrganization[];
    }
  | { status: 'choose'; organizations: ActiveOrganization[] }
  | { status: 'none' };

/**
 * The active organization of an account that is a member of `organizations`,
 * with `cookieId` in the cookie: the one of the cookie, while the account is
 * a member of it; else the only one. With several and no valid cookie, the
 * account has to choose.
 */
export function activeOrganizationOf(
  organizations: ActiveOrganization[],
  cookieId: string | undefined,
): ActiveOrganizationChoice {
  if (organizations.length === 0) return { status: 'none' };
  const organization =
    organizations.find(({ id }) => id === cookieId) ??
    (organizations.length === 1 ? organizations[0] : undefined);
  return organization
    ? { status: 'active', organization, organizations }
    : { status: 'choose', organizations };
}

/**
 * The id the cookie keeps after something changed the organizations of the
 * account: `preferredId`, the one just created or joined, while the account
 * is a member of it; else `currentId`, the one of the cookie, while it still
 * is; else the only one. `undefined`, with several or none: no cookie.
 */
export function organizationToKeep(
  organizations: ActiveOrganization[],
  preferredId: string | undefined,
  currentId: string | undefined,
): string | undefined {
  const isMember = (id: string | undefined) =>
    organizations.some((organization) => organization.id === id);
  if (isMember(preferredId)) return preferredId;
  const choice = activeOrganizationOf(organizations, currentId);
  return choice.status === 'active' ? choice.organization.id : undefined;
}
