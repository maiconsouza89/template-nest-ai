import type { ComponentProps } from 'react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import type { PersonAccount } from './person-account';
import { personInitials } from './person-initials';

/**
 * The avatar of a person: the two letters of `personInitials`, in a
 * circle. Hidden from assistive technology: the name and the email are
 * next to it.
 */
export function PersonAvatar({
  person,
  size = 'default',
}: {
  person: PersonAccount;
  size?: ComponentProps<typeof Avatar>['size'];
}) {
  return (
    <Avatar size={size} aria-hidden="true">
      <AvatarFallback>{personInitials(person)}</AvatarFallback>
    </Avatar>
  );
}
