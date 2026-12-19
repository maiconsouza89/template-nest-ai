import { OrganizationAvatar } from '@/components/identity/organization-avatar';
import { AreaHeader } from '@/components/layout/area-header';
import { Badge } from '@/components/ui/badge';
import { type Organization, roleBadgeLabel } from './organization';

/**
 * The header of the area of the organization: its avatar of 64px, or
 * `image`, the block of the logo, which puts the avatar with its button
 * and the line under the name; its name, cut with an ellipsis when long,
 * and the role in it of who sees it.
 */
export function OrganizationHeader({
  organization,
  image,
}: {
  organization: Organization;
  image?: React.ReactNode;
}) {
  return (
    <AreaHeader
      avatar={<OrganizationAvatar organization={organization} size="xl" />}
      image={image}
    >
      <div className="flex min-w-0 items-center gap-2">
        <h1 className="min-w-0 truncate text-2xl leading-8 font-semibold">
          {organization.name}
        </h1>
        <Badge variant="outline">{roleBadgeLabel(organization.role)}</Badge>
      </div>
    </AreaHeader>
  );
}
