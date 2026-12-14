'use client';

import { Building2, House, ListTodo, type LucideIcon } from 'lucide-react';
import type { Route } from 'next';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
} from '@/components/ui/sidebar';
import { type Section, SECTION_TITLES, sectionOf } from './sections';

interface NavItem {
  section: Section;
  href: Route;
  icon: LucideIcon;
}

/**
 * The links of the main navigation, the one of the current section marked.
 * Without a pathname, the fallback while it is read, none is.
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

  return (
    <nav aria-label="Navegação principal">
      <SidebarMenu>
        {items.map(({ section, href, icon: Icon }) => {
          const isCurrent = section === current;
          return (
            <SidebarMenuItem key={section}>
              <SidebarMenuButton
                isActive={isCurrent}
                render={
                  <Link
                    href={href}
                    aria-current={isCurrent ? 'page' : undefined}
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
