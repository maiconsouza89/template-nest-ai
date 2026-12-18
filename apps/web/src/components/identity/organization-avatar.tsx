import { cn } from 'cn';
import type { ComponentProps } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';

/**
 * The letters of the avatar of the organization of `name`: its first two,
 * without the spaces at the ends, in upper case. By code point: an emoji
 * is not cut in half.
 */
export function organizationInitials(name: string): string {
  return Array.from(name.trim()).slice(0, 2).join('').toUpperCase();
}

/**
 * The avatar of an organization, in a square with rounded corners: its
 * logo, when it has one, or its initials while it loads, when it fails,
 * and without one. Hidden from assistive technology, the logo with an empty
 * alternative text: the name is next to it.
 */
export function OrganizationAvatar({
  organization,
  size = 'default',
  className,
}: {
  organization: { name: string; logoUrl?: string | null };
  size?: ComponentProps<typeof Avatar>['size'];
  className?: string;
}) {
  return (
    <Avatar
      size={size}
      aria-hidden="true"
      className={cn('rounded-lg after:rounded-lg', className)}
    >
      {/* On the muted background, as the initials: a logo may be
          transparent around it. */}
      {organization.logoUrl && (
        <AvatarImage
          src={organization.logoUrl}
          alt=""
          className="rounded-lg bg-muted"
        />
      )}
      <AvatarFallback className="rounded-lg">
        {organizationInitials(organization.name)}
      </AvatarFallback>
    </Avatar>
  );
}
