import { LinkTabs } from '@/components/navigation/link-tabs';
import {
  type OrganizationRole,
  type OrganizationTabName,
  organizationTabPath,
} from './organization';
import { canSeeTab } from './organization-abilities';

/** The name of each tab of the area of the organization, in its order. */
export const ORGANIZATION_TAB_LABELS: Record<OrganizationTabName, string> = {
  general: 'Geral',
  members: 'Membros',
  invitations: 'Convites',
  danger: 'Zona de perigo',
};

/**
 * The tabs of the area of the organization of `organizationId`, each a link
 * to its page, `current` marked: the ones the role sees.
 */
export function OrganizationTabs({
  organizationId,
  role,
  current,
}: {
  organizationId: string;
  role: OrganizationRole;
  current: OrganizationTabName;
}) {
  const tabs = Object.keys(ORGANIZATION_TAB_LABELS) as OrganizationTabName[];
  return (
    <LinkTabs
      label="Seções da organização"
      tabs={tabs
        .filter((tab) => canSeeTab(role, tab))
        .map((tab) => ({
          href: organizationTabPath(organizationId, tab),
          label: ORGANIZATION_TAB_LABELS[tab],
          current: tab === current,
        }))}
    />
  );
}
