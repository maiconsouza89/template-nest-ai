import type { Crumb } from '@/components/layout/page-bar';
import type { components } from '@/lib/api/schema';
import { organizationTabPath } from '@/lib/navigation';

/** An organization, with the role in it of the account that reads it. */
export type Organization = components['schemas']['OrganizationResponse'];

export type OrganizationRole = Organization['role'];

/** A member of an organization. */
export type Member = components['schemas']['MemberResponse'];

/** A pending invitation to an organization. */
export type Invitation = components['schemas']['InvitationResponse'];

// The paths of the tabs live with the notices of the area, which build on
// them: `src/lib/` does not import a feature.
export {
  type OrganizationTabName,
  organizationTabPath,
} from '@/lib/navigation';

/**
 * The first crumb of the pages of the organizations: the list of them,
 * `linked` from the pages under it, which go back to it on the phone by
 * "Voltar às organizações".
 */
export const organizationsCrumb = (linked: boolean): Crumb =>
  linked
    ? {
        label: 'Organizações',
        href: '/organizations',
        back: 'Voltar às organizações',
      }
    : { label: 'Organizações' };

/** The page of the organization of `id`, its tab General, with the query of `params`, if any. */
export const organizationPath = (id: string, params?: Record<string, string>) =>
  organizationTabPath(id, 'general', params);

const ROLE_LABELS: Record<OrganizationRole, string> = {
  owner: 'proprietário',
  admin: 'administrador',
  member: 'membro',
};

/** Every role in an organization, from the highest. */
export const ORGANIZATION_ROLES = Object.keys(
  ROLE_LABELS,
) as OrganizationRole[];

/** The role in an organization, as the pages show it. */
export const roleLabel = (role: OrganizationRole) => ROLE_LABELS[role];

const ROLE_BADGE_LABELS: Record<OrganizationRole, string> = {
  owner: 'Proprietário',
  admin: 'Administrador',
  member: 'Membro',
};

/** The role in an organization, as a badge or an option shows it. */
export const roleBadgeLabel = (role: OrganizationRole) =>
  ROLE_BADGE_LABELS[role];

const DATE = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeZone: 'America/Sao_Paulo',
});

/** A date and time of the API, as the day in Brazil: `dd/mm/aaaa`. */
export const formatDate = (iso: string) => DATE.format(new Date(iso));
