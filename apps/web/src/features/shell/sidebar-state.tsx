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
 * same one the inline scripts read before the first paint, so React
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

const collapsed = `(${isSidebarCollapsed.toString()})(document.cookie)`;

// Runs as the first child of the sidebar, before its content is parsed:
// collapses it as React would render it, so no frame shows it open and its
// width never animates from the open one.
const SIDEBAR_SCRIPT = `{try{if(${collapsed}){var s=document.currentScript.parentElement;s.setAttribute("data-state","collapsed");s.setAttribute("data-collapsible","icon")}}catch(e){}}`;

// Runs after the toggle of the top bar: names it by what it does, also on
// the phone, where it opens the panel of the menu. The toggle is found by
// data-sidebar: wrapped in TooltipTrigger, its data-slot is
// "tooltip-trigger".
const TOGGLE_SCRIPT = `{try{if(${collapsed}||matchMedia(${JSON.stringify(MOBILE_QUERY)}).matches){var b=document.querySelector('[data-sidebar="trigger"]');if(b)b.setAttribute("aria-label",${JSON.stringify(OPEN_LABEL)})}}catch(e){}}`;

/**
 * An inline script, as in the guide of Next (Preventing flash before
 * hydration, InlineScript): it runs on a full load only; on the client, the
 * type turns it into text, and React keeps the state it already has.
 */
function InlineScript({ script }: { script: string }) {
  return (
    <script
      type={typeof window === 'undefined' ? 'text/javascript' : 'text/plain'}
      suppressHydrationWarning
      dangerouslySetInnerHTML={{ __html: script }}
    />
  );
}

/**
 * The script that collapses the sidebar before the first paint, from the
 * cookie. Pass it to the `stateScript` of `Sidebar`: it must run before the
 * content of the sidebar is parsed, or a slow network paints it open.
 */
export function SidebarStateScript() {
  return <InlineScript script={SIDEBAR_SCRIPT} />;
}

/** The script that names the toggle of the top bar. Render it after it. */
export function ToggleLabelScript() {
  return <InlineScript script={TOGGLE_SCRIPT} />;
}
