import { Person } from '@/components/identity/person';
import { Badge } from '@/components/ui/badge';
import type { CurrentUser } from '@/lib/session/current-user';

/**
 * The header of the area of the account: its avatar, its name, or "Sem
 * nome", and its email, each cut with an ellipsis when long. The badge
 * "Administrador do sistema" by the name of an admin, the badge "Email não
 * verificado" by an email still to be confirmed.
 */
export function AccountHeader({ user }: { user: CurrentUser }) {
  return (
    <header className="flex min-w-0 flex-col">
      <h1 className="sr-only">Sua conta</h1>
      <Person
        size="lg"
        person={{
          email: user.email,
          name: user.name,
          photoUrl: user.photoUrl,
        }}
        nameEnd={
          user.role === 'admin' && (
            <Badge variant="outline">Administrador do sistema</Badge>
          )
        }
        emailEnd={
          !user.emailVerified && (
            <Badge variant="outline">Email não verificado</Badge>
          )
        }
      />
    </header>
  );
}
