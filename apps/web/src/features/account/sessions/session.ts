import type { components } from '@/lib/api/schema';

/** A live session of the account, as the API lists it. */
export type AccountSession = components['schemas']['SessionResponse'];

/**
 * What a session is called: "`<browser>` no `<system>`", or "Dispositivo
 * desconhecido" when the API did not recognize one of the two.
 */
export const sessionLabel = ({
  browser,
  os,
}: Pick<AccountSession, 'browser' | 'os'>): string =>
  browser && os ? `${browser} no ${os}` : 'Dispositivo desconhecido';

const RELATIVE = new Intl.RelativeTimeFormat('pt-BR', { numeric: 'always' });

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/**
 * When the session was last used, from `now`: "agora" under a minute, then
 * "há 5 minutos" up to 59, "há 3 horas" up to 23, and days after, each
 * rounded down.
 */
export function lastActiveText(lastActiveAt: string, now: Date): string {
  const elapsed = Math.max(0, now.getTime() - Date.parse(lastActiveAt));
  if (elapsed < MINUTE) return 'Último acesso agora';
  const [amount, unit] =
    elapsed < HOUR
      ? [Math.floor(elapsed / MINUTE), 'minute' as const]
      : elapsed < DAY
        ? [Math.floor(elapsed / HOUR), 'hour' as const]
        : [Math.floor(elapsed / DAY), 'day' as const];
  return `Último acesso ${RELATIVE.format(-amount, unit)}`;
}

const DATE = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeZone: 'America/Sao_Paulo',
});

/** When the session began, as the day in Brazil, `dd/mm/aaaa`. */
export const startedText = (createdAt: string): string =>
  `Iniciada em ${DATE.format(new Date(createdAt))}`;
