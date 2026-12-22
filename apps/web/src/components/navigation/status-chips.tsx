// A client component: below `md`, it watches the scroll of the line to fade
// its right edge only while a chip is hidden there.
'use client';

import Link from 'next/link';
import type { Route } from 'next';
import { useEffect, useRef, useState } from 'react';

/** A chip of `StatusChips`: the link to its list, and its count, if any. */
export interface StatusChip {
  href: Route;
  label: string;
  count?: number;
  current: boolean;
}

// The look of a chip: a pill, 32px on the computer and 44px on the phone;
// the current one filled with the color of the text, the others bordered.
const CHIP =
  'group inline-flex h-11 shrink-0 items-center gap-2 rounded-full border pr-2 pl-3 text-sm whitespace-nowrap transition-colors outline-none hover:not-aria-[current=page]:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 md:h-8 md:pr-1.5 aria-[current=page]:border-foreground aria-[current=page]:bg-foreground aria-[current=page]:font-medium aria-[current=page]:text-background';

// The count of a chip, in a badge of its own.
const COUNT =
  'inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-muted px-1.5 text-xs text-muted-foreground group-aria-[current=page]:bg-background group-aria-[current=page]:text-foreground';

/**
 * Chips that are links, each to a list filtered by a status, with how many
 * it has in a badge when `count` is given: the one in sight marked by
 * `aria-current="page"`. A navigation named `label`. On the phone they stay
 * in one line that scrolls sideways, without a scrollbar, its right edge
 * faded while the last chip is not whole in sight; from `md` on, they wrap.
 * The name of a link is its label and its count, as "Todas 12".
 */
export function StatusChips({
  label,
  chips,
}: {
  label: string;
  chips: StatusChip[];
}) {
  const line = useRef<HTMLDivElement>(null);
  // Faded until the line is measured: without JavaScript, the chips that do
  // not fit still look cut.
  const [faded, setFaded] = useState(true);

  useEffect(() => {
    const element = line.current;
    if (!element) return;
    // A pixel of rounding: at the end, the last chip is whole.
    const measure = () =>
      setFaded(
        element.scrollLeft + element.clientWidth < element.scrollWidth - 1,
      );
    measure();
    element.addEventListener('scroll', measure, { passive: true });
    const resized = new ResizeObserver(measure);
    resized.observe(element);
    return () => {
      element.removeEventListener('scroll', measure);
      resized.disconnect();
    };
  }, []);

  return (
    <nav
      aria-label={label}
      data-slot="status-chips"
      className="relative max-w-full min-w-0"
    >
      <div
        ref={line}
        data-slot="status-chips-list"
        className="flex gap-1.5 overflow-x-auto [scrollbar-width:none] md:flex-wrap md:overflow-visible [&::-webkit-scrollbar]:hidden"
      >
        {chips.map(({ href, label: text, count, current }) => (
          <Link
            key={href}
            href={href}
            aria-current={current ? 'page' : undefined}
            className={CHIP}
          >
            {text}
            {count !== undefined && (
              <>
                {/* A space in the text: the name of the link is "Todas 12". */}{' '}
                <span data-slot="status-chip-count" className={COUNT}>
                  {count}
                </span>
              </>
            )}
          </Link>
        ))}
      </div>
      <div
        aria-hidden="true"
        hidden={!faded}
        data-slot="status-chips-fade"
        className="pointer-events-none absolute inset-y-0 right-0 w-12 bg-linear-to-l from-background md:hidden"
      />
    </nav>
  );
}
