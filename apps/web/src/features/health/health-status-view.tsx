import type { Health } from './get-health';

const API = {
  up: 'API no ar',
  down: 'API indisponível',
} satisfies Record<Health['api'], string>;

const DATABASE = {
  up: 'Banco de dados no ar',
  down: 'Banco de dados fora do ar',
  unknown: 'Banco de dados: estado desconhecido',
} satisfies Record<Health['database'], string>;

export function HealthStatusView({ health }: { health: Health }) {
  return (
    <ul className="mt-6 space-y-2">
      <li className={health.api === 'up' ? 'text-green-700' : 'text-red-700'}>
        {API[health.api]}
      </li>
      <li
        className={
          health.database === 'up'
            ? 'text-green-700'
            : health.database === 'down'
              ? 'text-red-700'
              : 'text-neutral-600'
        }
      >
        {DATABASE[health.database]}
      </li>
    </ul>
  );
}
