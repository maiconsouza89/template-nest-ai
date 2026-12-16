import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { cn } from 'cn';

/**
 * The letters of the avatar of the organization of `name`: its first two,
 * without the spaces at the ends, in upper case. By code point: an emoji
 * is not cut in half.
 */
export function organizationInitials(name: string): string {
  return Array.from(name.trim()).slice(0, 2).join('').toUpperCase();
}

/**
 * The avatar of an organization: its initials in a square with rounded
 * corners. Hidden from assistive technology: the name is next to it.
 */
export function OrganizationAvatar({
  name,
  className,
}: {
  name: string;
  className?: string;
}) {
  return (
    <Avatar
      aria-hidden="true"
      className={cn('rounded-lg after:rounded-lg', className)}
    >
      <AvatarFallback className="rounded-lg">
        {organizationInitials(name)}
      </AvatarFallback>
    </Avatar>
  );
}
