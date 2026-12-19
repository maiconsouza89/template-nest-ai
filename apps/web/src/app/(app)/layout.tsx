import { Suspense } from 'react';
import { NoticeToaster } from '@/components/feedback/notice-toaster';
import { SidebarToggle } from '@/components/layout/sidebar-toggle';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuItem,
} from '@/components/ui/sidebar';
import { chooseOrganizationAction } from '@/features/active-organization/actions';
import { ActiveOrganizationName } from '@/features/active-organization/active-organization-name';
import { ChooseOrganizationGate } from '@/features/active-organization/choose-organization-gate';
import { UserMenu } from '@/features/auth/user-menu/user-menu';
import { ActiveCommandPalette } from '@/features/command-palette/active-command-palette';
import { CommandPalette } from '@/features/command-palette/command-palette';
import { CommandPaletteButton } from '@/features/command-palette/command-palette-button';
import { GettingStartedCard } from '@/features/onboarding/getting-started-card';
import { MainNav } from '@/features/shell/main-nav';
import {
  MobileOrganizationName,
  MobileOrganizationNameSkeleton,
} from '@/features/shell/mobile-organization-name';
import {
  OrganizationSwitcherSkeleton,
  UserMenuSkeleton,
} from '@/features/shell/sidebar-skeletons';
import {
  ShellSidebarProvider,
  SidebarStateScript,
} from '@/features/shell/sidebar-state';
import { searchTasksAction } from '@/features/tasks/search/actions';

// The pages of the app, in the shell: the sidebar, with the active
// organization, the button of the command palette, the main navigation, the
// card of the getting started, for the owner, and the account, and the
// page. On the computer, the sidebar sits on the frame and the page in a
// panel, with its own bar at the top (`PageBar`); the sidebar collapses to
// its icons. On the phone, a bar at the top, with the active organization,
// opens the sidebar in a panel. The group does not enter the URL.
export default function AppLayout({ children }: LayoutProps<'/'>) {
  return (
    <>
      <ShellSidebarProvider>
        <aside aria-label="Menu lateral">
          <Sidebar
            variant="inset"
            collapsible="icon"
            stateScript={<SidebarStateScript />}
          >
            {/* Read the session on every request: the rest is prerendered. */}
            <SidebarHeader>
              <SidebarMenu>
                <SidebarMenuItem>
                  <Suspense fallback={<OrganizationSwitcherSkeleton />}>
                    <ActiveOrganizationName />
                  </Suspense>
                </SidebarMenuItem>
                <CommandPaletteButton />
              </SidebarMenu>
            </SidebarHeader>
            <SidebarContent className="px-2">
              <MainNav />
            </SidebarContent>
            <SidebarFooter>
              <Suspense fallback={null}>
                <GettingStartedCard />
              </Suspense>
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
          {/* Only on the phone: on the computer, each page has its bar.
              By CSS, so the first paint does not wait for React. */}
          <header className="flex h-12 shrink-0 items-center gap-2 border-b bg-background px-4 md:hidden">
            <SidebarToggle />
            <div className="flex min-w-0 items-center">
              <Suspense fallback={<MobileOrganizationNameSkeleton />}>
                <MobileOrganizationName />
              </Suspense>
            </div>
          </header>
          {/* The panel: 8px from the window and from the sidebar, also
              collapsed, where the sidebar is 2px wider than its gap. Not by
              the peer-data classes of the inset variant: the sidebar is in
              the <aside>, not beside the panel. */}
          <SidebarInset className="md:m-2 md:ml-0 md:w-auto md:rounded-[12px] md:border md:bg-shell-panel md:shadow-xs md:group-has-[[data-collapsible=icon]]/sidebar-wrapper:ml-0.5">
            {children}
          </SidebarInset>
        </div>
      </ShellSidebarProvider>
      <Suspense fallback={null}>
        <ChooseOrganizationGate />
      </Suspense>
      <NoticeToaster />
      {/* The command palette and the shortcuts of the keyboard: until the
          session is read, without the active organization. */}
      <Suspense fallback={<CommandPalette />}>
        <ActiveCommandPalette
          searchTasks={searchTasksAction}
          chooseOrganization={chooseOrganizationAction}
        />
      </Suspense>
    </>
  );
}
