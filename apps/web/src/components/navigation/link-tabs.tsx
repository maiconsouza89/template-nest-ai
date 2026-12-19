// A client component: the look of the tabs comes from `tabsListVariants`,
// of the client module of `Tabs`, which the server cannot call.
'use client';

import Link from 'next/link';
import type { Route } from 'next';
import { tabsListVariants } from '@/components/ui/tabs';
import { cn } from 'cn';

/** A tab of `LinkTabs`: the link to its page, and whether it is in sight. */
export interface LinkTab {
  href: Route;
  label: string;
  current: boolean;
}

// The look of the trigger of `TabsTrigger`, marked by `aria-current`.
const LINK =
  'relative inline-flex h-[calc(100%-1px)] items-center justify-center rounded-md border border-transparent px-3 py-0.5 text-sm font-medium whitespace-nowrap text-foreground/60 transition-all hover:text-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-1 focus-visible:outline-ring dark:text-muted-foreground dark:hover:text-foreground aria-[current=page]:bg-background aria-[current=page]:text-foreground aria-[current=page]:shadow-sm dark:aria-[current=page]:border-input dark:aria-[current=page]:bg-input/30 dark:aria-[current=page]:text-foreground';

/**
 * Tabs that are links, each to a page of its own, with the look of the
 * `Tabs` of shadcn: the one in sight marked by `aria-current="page"`. A
 * navigation named `label`. They scroll sideways when they do not fit, as
 * on a phone.
 */
export function LinkTabs({ label, tabs }: { label: string; tabs: LinkTab[] }) {
  return (
    <nav
      aria-label={label}
      className="max-w-full overflow-x-auto overflow-y-hidden"
    >
      <div className={cn(tabsListVariants(), 'h-8')}>
        {tabs.map(({ href, label: text, current }) => (
          <Link
            key={href}
            href={href}
            aria-current={current ? 'page' : undefined}
            className={LINK}
          >
            {text}
          </Link>
        ))}
      </div>
    </nav>
  );
}
