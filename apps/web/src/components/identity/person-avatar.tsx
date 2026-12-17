import type { ComponentProps } from 'react';
import { Avatar, AvatarFallback, AvatarImage } from '@/components/ui/avatar';
import type { PersonAccount } from './person-account';
import { personInitials } from './person-initials';

/**
 * The avatar of a person, in a circle: the photo, when it has one, or the
 * two letters of `personInitials` while it loads, when it fails, and
 * without one. Hidden from assistive technology, the photo with an empty
 * alternative text: the name and the email are next to it.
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
      {person.photoUrl && <AvatarImage src={person.photoUrl} alt="" />}
      <AvatarFallback>{personInitials(person)}</AvatarFallback>
    </Avatar>
  );
}
