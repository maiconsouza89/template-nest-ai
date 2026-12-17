'use client';

import { useSelectedLayoutSegment } from 'next/navigation';
import { LinkTabs } from '@/components/navigation/link-tabs';
import { type AccountTabName, accountTabPath } from '@/lib/navigation';

const TABS: { tab: AccountTabName; label: string }[] = [
  { tab: 'profile', label: 'Perfil' },
  { tab: 'security', label: 'Segurança' },
  { tab: 'danger', label: 'Zona de perigo' },
];

/**
 * The tabs of the area of the account, each a link to its page, the one in
 * sight marked. Read from the URL, since the layout does not render again
 * from tab to tab.
 */
export function AccountTabs() {
  // The segment under the area: none for Profile.
  const current = useSelectedLayoutSegment() ?? 'profile';
  return (
    <LinkTabs
      label="Seções da conta"
      tabs={TABS.map(({ tab, label }) => ({
        href: accountTabPath(tab),
        label,
        current: tab === current,
      }))}
    />
  );
}
