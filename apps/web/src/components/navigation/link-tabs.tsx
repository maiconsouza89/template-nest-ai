import Link from 'next/link';
import type { Route } from 'next';

/** A tab of `LinkTabs`: the link to its page, and whether it is in sight. */
export interface LinkTab {
  href: Route;
  label: string;
  current: boolean;
}

// The look of the `line` tabs: no fill, the one in sight with the text of
// the foreground over a line of 2px of the primary color, the others gray
// and with no line. 36px tall on the computer, 44px on a phone. The ring
// of the focus inside the link: the navigation cuts what goes out of it.
const LINK =
  'inline-flex h-11 shrink-0 items-center justify-center rounded-t-md border-b-2 border-transparent px-3 text-sm font-medium whitespace-nowrap text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset md:h-9 aria-[current=page]:border-primary aria-[current=page]:text-foreground';

/**
 * Tabs that are links, each to a page of its own, underlined: the one in
 * sight marked by `aria-current="page"`. A navigation named `label`. They
 * scroll sideways when they do not fit, as on a phone.
 */
export function LinkTabs({ label, tabs }: { label: string; tabs: LinkTab[] }) {
  return (
    <nav
      aria-label={label}
      className="max-w-full overflow-x-auto overflow-y-hidden"
    >
      <div className="flex w-max gap-1">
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
