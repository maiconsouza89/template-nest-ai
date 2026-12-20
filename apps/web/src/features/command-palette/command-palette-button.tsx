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
import { cn } from 'cn';
import { openPalette } from './palette-store';
import { isMac } from './shortcut-keys';

const LABEL = 'Buscar ou executar…';
/**
 * The shortcut out of the macOS, narrower than the Kbd of the Figma
 * (442:1438), drawn with ⌘K: "Ctrl+K" in it takes 56px of the 224 of the
 * button, and the label, which needs 135, is cut. "Ctrl K", in the font of
 * the text at 11px and 4px from each side, takes 38, and the label is
 * whole.
 */
const COMPACT_KBD = 'px-1 font-sans text-[11px]';

/** The toggle of the menu in sight: on the phone, the one of its bar. */
function visibleMenuToggle(): HTMLElement | null {
  const toggles = document.querySelectorAll<HTMLElement>(
    '[data-sidebar="trigger"]',
  );
  return [...toggles].find((toggle) => toggle.checkVisibility()) ?? null;
}

/**
 * "Buscar ou executar…", in the header of the sidebar, with the shortcut:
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
        <Kbd
          aria-hidden
          className={cn(
            'group-data-[collapsible=icon]:hidden',
            !mac && COMPACT_KBD,
          )}
        >
          {mac ? '⌘K' : 'Ctrl K'}
        </Kbd>
      </SidebarMenuButton>
    </SidebarMenuItem>
  );
}
