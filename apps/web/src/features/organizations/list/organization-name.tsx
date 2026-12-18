import Link from 'next/link';
import { OrganizationAvatar } from '@/components/identity/organization-avatar';
import { Badge } from '@/components/ui/badge';
import { type Organization, organizationPath } from '../organization';

/** The avatar, the name of an organization, a link to it, and its badge when it is the active one. */
export function OrganizationName({
  organization,
  active,
}: {
  organization: Organization;
  active: boolean;
}) {
  const { id, name } = organization;
  return (
    <div className="flex min-w-0 items-center gap-2">
      <OrganizationAvatar
        organization={organization}
        className="size-6 *:data-[slot=avatar-fallback]:text-xs"
      />
      <Link
        href={organizationPath(id)}
        title={name}
        className="min-w-0 truncate underline-offset-4 hover:underline"
      >
        {name}
      </Link>
      {active && <Badge>Ativa</Badge>}
    </div>
  );
}
