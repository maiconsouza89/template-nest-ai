'use client';

import { usePathname } from 'next/navigation';
import { type ReactNode, Suspense, useEffect } from 'react';
import {
  isSidebarCollapsed,
  COLLAPSED_EXPRESSION,
} from '@/components/layout/sidebar-cookie';
import { SidebarProvider, useSidebar } from '@/components/ui/sidebar';
import { InlineScript } from '@/lib/inline-script';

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

// Runs as the first child of the sidebar, before its content is parsed:
// collapses it as React would render it, so no frame shows it open and its
// width never animates from the open one.
const SIDEBAR_SCRIPT = `{try{if(${COLLAPSED_EXPRESSION}){var s=document.currentScript.parentElement;s.setAttribute("data-state","collapsed");s.setAttribute("data-collapsible","icon")}}catch(e){}}`;

/**
 * The script that collapses the sidebar before the first paint, from the
 * cookie. Pass it to the `stateScript` of `Sidebar`: it must run before the
 * content of the sidebar is parsed, or a slow network paints it open.
 */
export function SidebarStateScript() {
  return <InlineScript script={SIDEBAR_SCRIPT} />;
}
