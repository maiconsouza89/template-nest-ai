'use client';

import Link from 'next/link';
import { useSelectedLayoutSegment } from 'next/navigation';
import { tabsListVariants } from '@/components/ui/tabs';
import { cn } from 'cn';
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

// The look of the trigger of `TabsTrigger`, marked by `aria-current`.
const LINK =
  'relative inline-flex h-[calc(100%-1px)] items-center justify-center rounded-md border border-transparent px-3 py-0.5 text-sm font-medium whitespace-nowrap text-foreground/60 transition-all hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-1 focus-visible:outline-ring dark:text-muted-foreground dark:hover:text-foreground aria-[current=page]:bg-background aria-[current=page]:text-foreground aria-[current=page]:shadow-sm dark:aria-[current=page]:border-input dark:aria-[current=page]:bg-input/30 dark:aria-[current=page]:text-foreground';

/**
 * The tabs of the area of the organization of `organizationId`, each a link
 * to its page, the one in sight marked: the ones the role sees. Read from
 * the URL, since the layout does not render again from tab to tab. They
 * scroll sideways when they do not fit, as on a phone.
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
    <nav
      aria-label="Seções da organização"
      className="max-w-full overflow-x-auto overflow-y-hidden"
    >
      <div className={cn(tabsListVariants(), 'h-8')}>
        {TABS.filter(({ tab }) => canSeeTab(role, tab)).map(
          ({ tab, label }) => (
            <Link
              key={tab}
              href={organizationTabPath(organizationId, tab)}
              aria-current={tab === current ? 'page' : undefined}
              className={LINK}
            >
              {label}
            </Link>
          ),
        )}
      </div>
    </nav>
  );
}
