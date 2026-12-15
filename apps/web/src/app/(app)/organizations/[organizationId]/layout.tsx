import { OrganizationArea } from '@/features/organizations/organization-area';

// A blocking route, with nothing in `<Suspense>`: the header, the tabs and
// the tab come in the HTML, and show without JavaScript.
export const instant = false;

export default function OrganizationLayout({
  params,
  children,
}: LayoutProps<'/organizations/[organizationId]'>) {
  return <OrganizationArea params={params}>{children}</OrganizationArea>;
}
