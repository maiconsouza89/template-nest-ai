import { LinkTabs } from '@/components/navigation/link-tabs';
import { type AccountTabName, accountTabPath } from '@/lib/navigation';

/** The name of each tab of the area of the account, in its order. */
export const ACCOUNT_TAB_LABELS: Record<AccountTabName, string> = {
  profile: 'Perfil',
  security: 'Segurança',
  danger: 'Zona de perigo',
};

/**
 * The tabs of the area of the account, each a link to its page, `current`
 * marked.
 */
export function AccountTabs({ current }: { current: AccountTabName }) {
  const tabs = Object.keys(ACCOUNT_TAB_LABELS) as AccountTabName[];
  return (
    <LinkTabs
      label="Seções da conta"
      tabs={tabs.map((tab) => ({
        href: accountTabPath(tab),
        label: ACCOUNT_TAB_LABELS[tab],
        current: tab === current,
      }))}
    />
  );
}
