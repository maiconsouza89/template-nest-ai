'use client';

import { useRef } from 'react';
import { SidebarTrigger, useSidebar } from '@/components/ui/sidebar';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { MOBILE_QUERY } from '@/hooks/use-mobile';
import { InlineScript } from '@/lib/inline-script';
import { COLLAPSED_EXPRESSION } from './sidebar-cookie';

// What the toggle says, by what a click on it does.
const COLLAPSE_LABEL = 'Recolher menu';
const OPEN_LABEL = 'Abrir menu';

// Runs after the toggles: names every toggle of the page by what it does,
// also on the phone, where it opens the panel of the menu. The page has
// two, the one of the bar of the phone and the one of the bar of the page,
// each hidden by CSS at the other width. Found by data-sidebar: wrapped in
// TooltipTrigger, its data-slot is "tooltip-trigger".
const TOGGLE_SCRIPT = `{try{if(${COLLAPSED_EXPRESSION}||matchMedia(${JSON.stringify(MOBILE_QUERY)}).matches){document.querySelectorAll('[data-sidebar="trigger"]').forEach(function(b){b.setAttribute("aria-label",${JSON.stringify(OPEN_LABEL)})})}}catch(e){}}`;

/**
 * The script that names the toggles of the page before the first paint.
 * Render it once, after the last one: the bar of the page renders it.
 */
export function ToggleLabelScript() {
  return <InlineScript script={TOGGLE_SCRIPT} />;
}

/**
 * The button that collapses or opens the sidebar, on the computer, or opens
 * the panel of the menu, on the phone, where it is 44px. Its name says what a click does;
 * `ToggleLabelScript` gives it before React does.
 */
export function SidebarToggle() {
  const { open, isMobile } = useSidebar();
  const label = open && !isMobile ? COLLAPSE_LABEL : OPEN_LABEL;
  // The tooltip opens beside the button, inside its landmark: in the body,
  // it would be content outside every landmark.
  const container = useRef<HTMLSpanElement>(null);
  return (
    <span ref={container} className="contents">
      <Tooltip>
        <TooltipTrigger
          render={
            <SidebarTrigger
              aria-label={label}
              // 44×44 on a phone, as every control there.
              className="max-md:size-11"
              // The script may have named it already: the DOM wins.
              suppressHydrationWarning
            />
          }
        />
        <TooltipContent side="bottom" container={container}>
          {label}
        </TooltipContent>
      </Tooltip>
    </span>
  );
}
