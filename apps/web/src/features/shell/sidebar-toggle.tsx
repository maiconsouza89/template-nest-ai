'use client';

import { useRef } from 'react';
import { SidebarTrigger, useSidebar } from '@/components/ui/sidebar';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import {
  COLLAPSE_LABEL,
  OPEN_LABEL,
  SidebarStateScript,
} from './sidebar-state';

/**
 * The button of the top bar that collapses or opens the sidebar, on the
 * computer, or opens the panel of the menu, on the phone. Its name says
 * what a click does. Followed by the script that sets the state of the
 * sidebar before the first paint.
 */
export function SidebarToggle() {
  const { open, isMobile } = useSidebar();
  const label = open && !isMobile ? COLLAPSE_LABEL : OPEN_LABEL;
  // The tooltip opens inside the top bar: in the body, it would be content
  // outside every landmark.
  const container = useRef<HTMLSpanElement>(null);
  return (
    <span ref={container} className="contents">
      <Tooltip>
        <TooltipTrigger
          render={
            <SidebarTrigger
              aria-label={label}
              // The script may have named it already: the DOM wins.
              suppressHydrationWarning
            />
          }
        />
        <TooltipContent side="bottom" container={container}>
          {label}
        </TooltipContent>
      </Tooltip>
      <SidebarStateScript />
    </span>
  );
}
