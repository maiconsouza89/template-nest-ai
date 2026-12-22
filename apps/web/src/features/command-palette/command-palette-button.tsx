'use client';

import { SearchIcon } from 'lucide-react';
import { useRef } from 'react';
import { Kbd } from '@/components/ui/kbd';
import {
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar';
import { useHydrated } from '@/hooks/use-hydrated';
import { openPalette } from './palette-store';
import { isMac } from './shortcut-keys';

// Short, to fit whole next to "Ctrl+K" in the 224px of the button: the
// one of the Figma, "Buscar ou executar…", was cut (gate final, Q-027).
const LABEL = 'Buscar…';

/** The toggle of the menu in sight: on the phone, the one of its bar. */
function visibleMenuToggle(): HTMLElement | null {
  const toggles = document.querySelectorAll<HTMLElement>(
    '[data-sidebar="trigger"]',
  );
  return [...toggles].find((toggle) => toggle.checkVisibility()) ?? null;
}

/**
 * "Buscar…", in the header of the sidebar, with the shortcut:
 * opens the command palette, which gives the focus back to it on closing.
 * Only with JavaScript, which the palette needs. With the sidebar
 * collapsed, only its icon, with the name in a tooltip. On the phone, it
 * closes the drawer of the menu, and the focus goes back to the toggle of
 * the bar, since the button left the screen.
 */
export function CommandPaletteButton() {
  const hydrated = useHydrated();
  const { isMobile, setOpenMobile } = useSidebar();
  // The tooltip opens inside the sidebar: in the body, it would be content
  // outside every landmark.
  const container = useRef<HTMLLIElement>(null);
  if (!hydrated) return null;

  const mac = isMac(navigator.platform);
  return (
    <SidebarMenuItem ref={container}>
      <SidebarMenuButton
        aria-keyshortcuts="Meta+K Control+K"
        tooltip={{ children: LABEL, container }}
        onClick={(event) => {
          if (isMobile) {
            setOpenMobile(false);
            openPalette(visibleMenuToggle());
          } else {
            openPalette(event.currentTarget);
          }
        }}
        className="h-9 border border-input bg-background pr-1.5 pl-2 text-muted-foreground"
      >
        <SearchIcon aria-hidden />
        <span className="min-w-0 flex-1 truncate">{LABEL}</span>
        <Kbd aria-hidden className="group-data-[collapsible=icon]:hidden">
          {mac ? '⌘K' : 'Ctrl+K'}
        </Kbd>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}
