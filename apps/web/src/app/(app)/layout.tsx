import { Suspense } from 'react';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuItem,
} from '@/components/ui/sidebar';
import { Separator } from '@/components/ui/separator';
import { ActiveOrganizationName } from '@/features/active-organization/active-organization-name';
import { ChooseOrganizationGate } from '@/features/active-organization/choose-organization-gate';
import { UserMenu } from '@/features/auth/user-menu/user-menu';
import { MainNav } from '@/features/shell/main-nav';
import {
  MobileOrganizationName,
  MobileOrganizationNameSkeleton,
} from '@/features/shell/mobile-organization-name';
import { SectionTitle } from '@/features/shell/section-title';
import {
  OrganizationSwitcherSkeleton,
  UserMenuSkeleton,
} from '@/features/shell/sidebar-skeletons';
import {
  ShellSidebarProvider,
  SidebarStateScript,
} from '@/features/shell/sidebar-state';
import { SidebarToggle } from '@/features/shell/sidebar-toggle';

// The pages of the app, in the shell: the sidebar, with the active
// organization, the main navigation and the account; the top bar; the page.
// On the computer, the sidebar collapses to its icons; on the phone, it opens
// in a panel from the top bar. The group does not enter the URL.
export default function AppLayout({ children }: LayoutProps<'/'>) {
  return (
    <>
      <ShellSidebarProvider>
        <aside aria-label="Menu lateral">
          <Sidebar collapsible="icon" stateScript={<SidebarStateScript />}>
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
                <SidebarMenuItem>
                  <Suspense fallback={<UserMenuSkeleton />}>
                    <UserMenu />
                  </Suspense>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarFooter>
          </Sidebar>
        </aside>
        <div className="flex min-w-0 flex-1 flex-col">
          {/* The phone shows the active organization; the computer, the
              section. By CSS, so the first paint does not wait for React. */}
          <header className="flex h-12 shrink-0 items-center gap-2 border-b px-4">
            <SidebarToggle />
            <Separator
              orientation="vertical"
              className="hidden data-vertical:h-4 data-vertical:self-center md:block"
            />
            <div className="hidden md:contents">
              <Suspense fallback={null}>
                <SectionTitle />
              </Suspense>
            </div>
            <div className="flex min-w-0 items-center md:hidden">
              <Suspense fallback={<MobileOrganizationNameSkeleton />}>
                <MobileOrganizationName />
              </Suspense>
            </div>
          </header>
          <SidebarInset>
            <div className="mx-auto w-full max-w-3xl px-6 py-10">
              {children}
            </div>
          </SidebarInset>
        </div>
      </ShellSidebarProvider>
      <Suspense fallback={null}>
        <ChooseOrganizationGate />
      </Suspense>
    </>
  );
}
