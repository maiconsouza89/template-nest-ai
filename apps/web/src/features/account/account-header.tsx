import { personName } from '@/components/identity/person-account';
import { PersonAvatar } from '@/components/identity/person-avatar';
import { AreaHeader } from '@/components/layout/area-header';
import { Badge } from '@/components/ui/badge';
import type { CurrentUser } from '@/lib/session/current-user';
import { cn } from 'cn';

/**
 * The header of the area of the account: its avatar of 64px, or `image`,
 * the block of the photo, which puts the avatar with its button and the
 * line under the name; its name, or "Sem nome" in gray, and its email,
 * each cut with an ellipsis when long. The badge "Administrador do
 * sistema" by the name of an admin, the badge "Email não verificado" by an
 * email still to be confirmed.
 */
export function AccountHeader({
  user,
  image,
}: {
  user: CurrentUser;
  image?: React.ReactNode;
}) {
  return (
    <AreaHeader avatar={<PersonAvatar person={user} size="xl" />} image={image}>
      <h1 className="sr-only">Sua conta</h1>
      <span className="flex min-w-0 items-center gap-2">
        <span
          data-slot="person-name"
          className={cn(
            'truncate text-2xl leading-8 font-semibold',
            !user.name && 'text-muted-foreground',
          )}
        >
          {personName(user)}
        </span>
        {user.role === 'admin' && (
          <Badge variant="outline">Administrador do sistema</Badge>
        )}
      </span>
      <span className="flex min-w-0 items-center gap-2">
        <span
          data-slot="person-email"
          className="truncate text-sm text-muted-foreground"
        >
          {user.email}
        </span>
        {!user.emailVerified && (
          <Badge variant="outline">Email não verificado</Badge>
        )}
      </span>
    </AreaHeader>
  );
}
