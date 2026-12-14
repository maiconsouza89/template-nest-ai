import { Suspense } from 'react';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuItem,
  SidebarProvider,
} from '@/components/ui/sidebar';
import { ActiveOrganizationName } from '@/features/active-organization/active-organization-name';
import { ChooseOrganizationGate } from '@/features/active-organization/choose-organization-gate';
import { UserMenu } from '@/features/auth/user-menu/user-menu';
import { MainNav } from '@/features/shell/main-nav';
import { SectionTitle } from '@/features/shell/section-title';
import {
  OrganizationSwitcherSkeleton,
  UserMenuSkeleton,
} from '@/features/shell/sidebar-skeletons';

// The pages of the app, in the shell: the sidebar, with the active
// organization, the main navigation and the account; the top bar; the page.
// The group does not enter the URL.
export default function AppLayout({ children }: LayoutProps<'/'>) {
  return (
    <>
      <SidebarProvider>
        <aside aria-label="Menu lateral">
          <Sidebar>
            {/* Read the session on every request: the rest is prerendered. */}
            <SidebarHeader>
              <SidebarMenu>
                <SidebarMenuItem>
                  <Suspense fallback={<OrganizationSwitcherSkeleton />}>
                    <ActiveOrganizationName />
                  </Suspense>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarHeader>
            <SidebarContent className="px-2">
              <MainNav />
            </SidebarContent>
            <SidebarFooter>
              <SidebarMenu>
                {/* Wraps the links of the menu of today in the width of the sidebar. */}
                <SidebarMenuItem className="[&>nav]:flex-wrap">
                  <Suspense fallback={<UserMenuSkeleton />}>
                    <UserMenu />
                  </Suspense>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarFooter>
          </Sidebar>
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          <header className="flex h-12 shrink-0 items-center border-b px-4">
            <Suspense fallback={null}>
              <SectionTitle />
            </Suspense>
          </header>
          <SidebarInset>
            <div className="mx-auto w-full max-w-3xl px-6 py-10">
              {children}
            </div>
          </SidebarInset>
        </div>
      </SidebarProvider>
      <Suspense fallback={null}>
        <ChooseOrganizationGate />
      </Suspense>
    </>
  );
}
