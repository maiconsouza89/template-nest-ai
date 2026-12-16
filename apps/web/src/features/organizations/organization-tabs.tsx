'use client';

import { useSelectedLayoutSegment } from 'next/navigation';
import { LinkTabs } from '@/components/navigation/link-tabs';
import {
  type OrganizationRole,
  type OrganizationTabName,
  organizationTabPath,
} from './organization';
import { canSeeTab } from './organization-abilities';

const TABS: { tab: OrganizationTabName; label: string }[] = [
  { tab: 'general', label: 'Geral' },
  { tab: 'members', label: 'Membros' },
  { tab: 'invitations', label: 'Convites' },
  { tab: 'danger', label: 'Zona de perigo' },
];

/**
 * The tabs of the area of the organization of `organizationId`, each a link
 * to its page, the one in sight marked: the ones the role sees. Read from
 * the URL, since the layout does not render again from tab to tab.
 */
export function OrganizationTabs({
  organizationId,
  role,
}: {
  organizationId: string;
  role: OrganizationRole;
}) {
  // The segment under the area: none for General.
  const current = useSelectedLayoutSegment() ?? 'general';
  return (
    <LinkTabs
      label="Seções da organização"
      tabs={TABS.filter(({ tab }) => canSeeTab(role, tab)).map(
        ({ tab, label }) => ({
          href: organizationTabPath(organizationId, tab),
          label,
          current: tab === current,
        }),
      )}
    />
  );
}
