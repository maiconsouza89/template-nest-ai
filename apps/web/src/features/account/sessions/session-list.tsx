import {
  SettingsCard,
  SettingsCardContent,
  SettingsCardFooter,
} from '@/components/layout/settings-card';
import { Badge } from '@/components/ui/badge';
import { EndOtherSessions } from './end-other-sessions';
import { EndSession } from './end-session';
import {
  type AccountSession,
  lastActiveText,
  sessionLabel,
  startedText,
} from './session';

/** The id of the title of the card, which names the list too. */
export const SESSIONS_TITLE_ID = 'active-sessions-title';

/**
 * The card of the live sessions of the account, in the order of the API,
 * with their last access from `now`: the one of this browser with its
 * badge, the others with "Encerrar", and "Encerrar as outras" in the
 * footer when there is one. On a phone, each row stacks its parts.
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
    <SettingsCard title="Sessões ativas" headingId={SESSIONS_TITLE_ID}>
      <SettingsCardContent>
        <ul aria-labelledby={SESSIONS_TITLE_ID} className="flex flex-col">
          {sessions.map((session) => {
            const label = sessionLabel(session);
            return (
              <li
                key={session.id}
                className="flex flex-col items-start gap-2 border-b py-3 first:pt-0 last:border-b-0 last:pb-0 sm:flex-row sm:items-center sm:gap-4"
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
      </SettingsCardContent>
      {hasOthers && (
        <SettingsCardFooter>
          <EndOtherSessions />
        </SettingsCardFooter>
      )}
    </SettingsCard>
  );
}
