import type { Route } from 'next';
import Link from 'next/link';
import { Fragment } from 'react';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb';
import { SidebarToggle, ToggleLabelScript } from './sidebar-toggle';

/** An item of the breadcrumb: a link to `href`, or the page, without one. */
export interface Crumb {
  label: string;
  href?: Route;
}

/**
 * How the crumb at `index` of `count` shrinks when the bar is short. The
 * section, first, never does; the page, last, does fully; a crumb between
 * them, such as the name of an organization, is capped at 240px and shrinks.
 */
function crumbWidth(index: number, count: number) {
  if (index === count - 1) return 'min-w-0';
  return index === 0 ? 'shrink-0' : 'min-w-0 max-w-60';
}

/**
 * The bar at the top of a page of the shell. On the computer, inside the
 * panel: the toggle of the sidebar, the breadcrumb of `crumbs`, from the
 * section to the page, and the `actions` of the page on the right. The last
 * crumb is the page, marked as the current one; an item that does not fit
 * is cut with an ellipsis, its whole text still its name, and the section
 * is never cut. On the phone, where the bar of the layout has the toggle,
 * only the line of the `actions`, at the top of the content, and none
 * without them. The actions render once: CSS moves them between the widths.
 */
export function PageBar({
  crumbs,
  actions,
}: {
  crumbs: Crumb[];
  actions?: React.ReactNode;
}) {
  return (
    <div
      data-slot="page-bar"
      className="flex items-center gap-2 md:min-h-13 md:border-b md:py-2 md:pr-5 md:pl-3"
    >
      <div className="hidden min-w-0 flex-1 items-center gap-2 md:flex">
        <SidebarToggle />
        {/* After the toggle of the phone, in the layout, and this one. */}
        <ToggleLabelScript />
        <Breadcrumb className="min-w-0 flex-1">
          <BreadcrumbList className="flex-nowrap">
            {crumbs.map(({ label, href }, index) => (
              <Fragment key={index}>
                {index > 0 && (
                  <BreadcrumbSeparator className="shrink-0">
                    /
                  </BreadcrumbSeparator>
                )}
                <BreadcrumbItem className={crumbWidth(index, crumbs.length)}>
                  {href ? (
                    <BreadcrumbLink
                      render={<Link href={href} />}
                      className="truncate"
                    >
                      {label}
                    </BreadcrumbLink>
                  ) : (
                    <BreadcrumbPage className="truncate font-medium">
                      {label}
                    </BreadcrumbPage>
                  )}
                </BreadcrumbItem>
              </Fragment>
            ))}
          </BreadcrumbList>
        </Breadcrumb>
      </div>
      {actions && (
        <div
          data-slot="page-actions"
          className="flex flex-wrap items-center gap-2 px-6 pt-6 empty:hidden md:shrink-0 md:flex-nowrap md:p-0"
        >
          {actions}
        </div>
      )}
    </div>
  );
}
