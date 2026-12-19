import { connection } from 'next/server';
import {
  SettingsCard,
  SettingsCardContent,
} from '@/components/layout/settings-card';
import { getAuthenticatedApi } from '@/lib/session/current-user';
import { EndRefusedSession } from '../end-refused-session';
import { readSessions } from './read-sessions.api';
import { SessionList } from './session-list';

/**
 * The sessions of the tab Security, asked to the API on every request, out
 * of `<Suspense>`: they show without JavaScript. The last access counts
 * from when the server read them. A list the API did not give tells so, in the card with no footer,
 * and the rest of the tab stays; a session it refused since the tab
 * checked it goes to the login, as the tab does.
 */
export async function AccountSessions() {
  await connection();
  const api = await getAuthenticatedApi();
  const answer = api ? await readSessions(api) : null;
  if (answer?.status === 401) return <EndRefusedSession tab="security" />;
  if (!answer?.ok) {
    return (
      <SettingsCard title="Sessões ativas">
        <SettingsCardContent>
          <p className="text-sm text-muted-foreground">
            Não foi possível carregar as sessões.
          </p>
        </SettingsCardContent>
      </SettingsCard>
    );
  }
  return <SessionList sessions={answer.data} now={new Date()} />;
}
