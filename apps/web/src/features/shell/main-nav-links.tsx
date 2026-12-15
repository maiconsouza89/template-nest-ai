'use client';

import { Building2, House, ListTodo, type LucideIcon } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useRef } from 'react';
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  useSidebar,
} from '@/components/ui/sidebar';
import { type Section, SECTION_TITLES, sectionOf } from './sections';

interface NavItem {
  section: Section;
  href: Route;
  icon: LucideIcon;
}

/**
 * The links of the main navigation, the one of the current section marked.
 * Without a pathname, the fallback while it is read, none is. With the
 * sidebar collapsed, each shows only its icon and its name in a tooltip; the
 * name stays in the link, as its accessible name. On the phone, following a
 * link closes the panel of the menu.
 */
export function MainNavList({
  organizationHref,
  pathname,
}: {
  organizationHref: Route;
  pathname?: string;
}) {
  const items: NavItem[] = [
    { section: 'home', href: '/', icon: House },
    { section: 'tasks', href: '/tasks', icon: ListTodo },
    { section: 'organization', href: organizationHref, icon: Building2 },
  ];
  const current = pathname === undefined ? undefined : sectionOf(pathname);
  const { setOpenMobile } = useSidebar();
  // The tooltips open inside the navigation: in the body, they would be
  // content outside every landmark.
  const nav = useRef<HTMLElement>(null);

  return (
    <nav ref={nav} aria-label="Navegação principal">
      <SidebarMenu>
        {items.map(({ section, href, icon: Icon }) => {
          const isCurrent = section === current;
          return (
            <SidebarMenuItem key={section}>
              <SidebarMenuButton
                isActive={isCurrent}
                tooltip={{ children: SECTION_TITLES[section], container: nav }}
                render={
                  <Link
                    href={href}
                    aria-current={isCurrent ? 'page' : undefined}
                    // A new page closes the panel too; this also closes it
                    // on a tap on the page in sight.
                    onClick={() => setOpenMobile(false)}
                  />
                }
              >
                <Icon aria-hidden />
                <span>{SECTION_TITLES[section]}</span>
              </SidebarMenuButton>
            </SidebarMenuItem>
          );
        })}
      </SidebarMenu>
    </nav>
  );
}

/** The links of the main navigation, the current section read from the URL. */
export function MainNavLinks({
  organizationHref,
}: {
  organizationHref: Route;
}) {
  return (
    <MainNavList organizationHref={organizationHref} pathname={usePathname()} />
  );
}
