import { Skeleton } from '@/components/ui/skeleton';

/**
 * While the session is read: a block the size of the button that takes its
 * place, at the top of the sidebar (the organization switcher) and at the
 * bottom (the account menu).
 */
function SidebarButtonSkeleton() {
  return <Skeleton className="h-12 w-full rounded-lg bg-sidebar-accent" />;
}

export {
  SidebarButtonSkeleton as OrganizationSwitcherSkeleton,
  SidebarButtonSkeleton as UserMenuSkeleton,
};
