import { Badge } from '@/components/ui/badge';
import { EndOtherSessions } from './end-other-sessions';
import { EndSession } from './end-session';
import {
  type AccountSession,
  lastActiveText,
  sessionLabel,
  startedText,
} from './session';

/**
 * The live sessions of the account, in the order of the API, with their
 * last access from `now`: the one of this browser with its badge, the
 * others with "Encerrar", and "Encerrar as outras" over them when there is
 * one. On a phone, each row stacks its parts.
 */
export function SessionList({
  sessions,
  now,
}: {
  sessions: readonly AccountSession[];
  now: Date;
}) {
  const hasOthers = sessions.some((session) => !session.current);
  return (
    <section
      aria-labelledby="active-sessions-title"
      className="flex flex-col gap-3"
    >
      <div className="flex flex-col items-start gap-3 sm:flex-row sm:items-center">
        <h2
          id="active-sessions-title"
          className="min-w-0 flex-1 text-lg font-semibold"
        >
          Sessões ativas
        </h2>
        {hasOthers && <EndOtherSessions />}
      </div>
      <ul aria-labelledby="active-sessions-title" className="flex flex-col">
        {sessions.map((session) => {
          const label = sessionLabel(session);
          return (
            <li
              key={session.id}
              className="flex flex-col items-start gap-2 border-b py-3 sm:flex-row sm:items-center sm:gap-4"
            >
              <div className="flex min-w-0 flex-1 flex-col gap-1">
                <p className="text-sm font-medium">{label}</p>
                <p className="text-[13px] text-muted-foreground">
                  {lastActiveText(session.lastActiveAt, now)} ·{' '}
                  {startedText(session.createdAt)}
                </p>
              </div>
              {session.current ? (
                <Badge variant="secondary">Esta sessão</Badge>
              ) : (
                <EndSession sessionId={session.id} label={label} />
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
