'use client';

import { usePathname } from 'next/navigation';
import { type ReactNode, Suspense, useEffect } from 'react';
import { SidebarProvider, useSidebar } from '@/components/ui/sidebar';
import { MOBILE_QUERY } from '@/hooks/use-mobile';
import { isSidebarCollapsed } from './sidebar-cookie';

// What the toggle of the top bar says, by what a click on it does.
export const COLLAPSE_LABEL = 'Recolher menu';
export const OPEN_LABEL = 'Abrir menu';

/**
 * The provider of the sidebar of the shell, with the state the browser
 * kept: collapsed or open. The server never reads it, so the layout stays
 * prerendered, open; in the browser, the state starts from the cookie, the
 * same one `SidebarStateScript` read before the first paint, so React
 * hydrates what the page already shows.
 */
export function ShellSidebarProvider({ children }: { children: ReactNode }) {
  return (
    <SidebarProvider
      defaultOpen={
        typeof window === 'undefined' || !isSidebarCollapsed(document.cookie)
      }
    >
      {/* The URL is read on the request: the rest stays prerendered. */}
      <Suspense fallback={null}>
        <CloseMenuOnNavigation />
      </Suspense>
      {children}
    </SidebarProvider>
  );
}

/**
 * On the phone, a new page closes the panel of the menu, whatever link or
 * redirect led to it.
 */
function CloseMenuOnNavigation() {
  const pathname = usePathname();
  const { setOpenMobile } = useSidebar();
  useEffect(() => setOpenMobile(false), [pathname, setOpenMobile]);
  return null;
}

// Runs while the HTML is parsed, after the sidebar and the toggle: collapses
// the sidebar as React would render it, and names the toggle by what it
// does, also on the phone, where it opens the panel of the menu. The toggle
// is found by data-sidebar: wrapped in TooltipTrigger, its data-slot is
// "tooltip-trigger".
const SCRIPT = `{try{var c=(${isSidebarCollapsed.toString()})(document.cookie);if(c){var s=document.querySelector('[data-slot="sidebar"][data-state]');if(s){s.setAttribute("data-state","collapsed");s.setAttribute("data-collapsible","icon")}}if(c||matchMedia(${JSON.stringify(MOBILE_QUERY)}).matches){var b=document.querySelector('[data-sidebar="trigger"]');if(b)b.setAttribute("aria-label",${JSON.stringify(OPEN_LABEL)})}}catch(e){}}`;

/**
 * The inline script of the state of the sidebar, as in the guide of Next
 * (Preventing flash before hydration, InlineScript): it runs on a full load
 * only; on the client, the type turns it into text, and React keeps the
 * state it already has. Render it after the toggle of the top bar.
 */
export function SidebarStateScript() {
  return (
    <script
      type={typeof window === 'undefined' ? 'text/javascript' : 'text/plain'}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: SCRIPT }}
    />
  );
}
