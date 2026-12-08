import { Alert, AlertTitle } from '@/components/ui/alert';
import type { Health } from './get-health.api';

const API = {
  up: 'API no ar',
  down: 'API indisponível',
} satisfies Record<Health['api'], string>;

const DATABASE = {
  up: 'Banco de dados no ar',
  down: 'Banco de dados fora do ar',
  unknown: 'Banco de dados: estado desconhecido',
} satisfies Record<Health['database'], string>;

/** One probe: plain text when up, an alert when down or unknown. */
function Status({
  state,
  children,
}: {
  state: 'up' | 'down' | 'unknown';
  children: string;
}) {
  if (state === 'up') return <p className="text-green-700">{children}</p>;
  return (
    <Alert variant={state === 'down' ? 'destructive' : 'default'}>
      <AlertTitle>{children}</AlertTitle>
    </Alert>
  );
}

export function HealthStatusView({ health }: { health: Health }) {
  return (
    <div className="space-y-2">
      <Status state={health.api}>{API[health.api]}</Status>
      <Status state={health.database}>{DATABASE[health.database]}</Status>
    </div>
  );
}
