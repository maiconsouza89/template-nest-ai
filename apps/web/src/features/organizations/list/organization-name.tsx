import Link from 'next/link';
import { OrganizationAvatar } from '@/components/identity/organization-avatar';
import { STRETCHED_LINK } from '@/components/navigation/stretched-link';
import { Badge } from '@/components/ui/badge';
import { cn } from 'cn';
import { type Organization, organizationPath } from '../organization';

/**
 * The avatar, the name of an organization, a link to it, and its badge when
 * it is the active one. `stretched`, the link covers the whole item around
 * it, as on the phone.
 */
export function OrganizationName({
  organization,
  active,
  stretched = false,
}: {
  organization: Organization;
  active: boolean;
  stretched?: boolean;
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
        className={cn(
          'min-w-0 truncate underline-offset-4 hover:underline',
          stretched && STRETCHED_LINK,
        )}
      >
        {name}
      </Link>
      {active && <Badge>Ativa</Badge>}
    </div>
  );
}
