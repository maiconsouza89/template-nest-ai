import { Badge } from '@/components/ui/badge';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import type { CurrentUser } from '@/lib/session/current-user';

const ROLES = {
  user: 'Usuário',
  admin: 'Administrador',
} satisfies Record<CurrentUser['role'], string>;

const DATE = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'long',
  timeZone: 'America/Sao_Paulo',
});

export function AccountDetailsView({ user }: { user: CurrentUser }) {
  return (
    <Card>
      <CardHeader>
        <CardTitle>
          <h1>Sua conta</h1>
        </CardTitle>
        <CardDescription>Os dados com que você entra no web.</CardDescription>
      </CardHeader>
      <CardContent>
        <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2">
          <dt className="text-muted-foreground">Email</dt>
          <dd className="flex flex-wrap items-center gap-2">
            {user.email}
            {!user.emailVerified && (
              <Badge variant="outline">Email não verificado</Badge>
            )}
          </dd>
          <dt className="text-muted-foreground">Papel</dt>
          <dd>{ROLES[user.role]}</dd>
          <dt className="text-muted-foreground">Conta criada em</dt>
          <dd>{DATE.format(new Date(user.createdAt))}</dd>
        </dl>
      </CardContent>
    </Card>
  );
}
