import { OrganizationAvatar } from '@/components/identity/organization-avatar';
import { Badge } from '@/components/ui/badge';
import { type Organization, roleBadgeLabel } from './organization';

/**
 * The header of the area of the organization: its avatar, its name, cut
 * with an ellipsis when long, and the role in it of who sees it.
 */
export function OrganizationHeader({
  organization,
}: {
  organization: Organization;
}) {
  return (
    <header className="flex min-w-0 items-center gap-3">
      <OrganizationAvatar organization={organization} className="size-10" />
      <h1 className="min-w-0 truncate text-3xl font-semibold">
        {organization.name}
      </h1>
      <Badge variant="outline">{roleBadgeLabel(organization.role)}</Badge>
    </header>
  );
}
