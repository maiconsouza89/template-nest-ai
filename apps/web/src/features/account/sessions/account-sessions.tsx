import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { Suspense } from 'react';
import { accountTabPath } from '@/lib/navigation';
import { getAuthenticatedApi } from '@/lib/session/current-user';
import { endSessionPath } from '@/lib/session/safe-next';
import { readSessions } from './read-sessions.api';
import { SessionList } from './session-list';

/**
 * The sessions of the tab Security, asked to the API on every request, out
 * of `<Suspense>`: they show without JavaScript. The last access counts
 * from when the server read them. A list the API did not give tells so,
 * and the rest of the tab stays; a session it refused since the tab
 * checked it goes to the login, as the tab does.
 */
export async function AccountSessions() {
  await connection();
  const api = await getAuthenticatedApi();
  const answer = api ? await readSessions(api) : null;
  if (answer?.status === 401) {
    // In `<Suspense>`: the response already began, and a redirect there
    // works without JavaScript too. `/session/end` drops the cookie.
    return (
      <Suspense>
        <EndRefusedSession />
      </Suspense>
    );
  }
  if (!answer?.ok) {
    return (
      <p className="text-sm text-muted-foreground">
        Não foi possível carregar as sessões.
      </p>
    );
  }
  return <SessionList sessions={answer.data} now={new Date()} />;
}

/** Goes to `/session/end`, which drops a session the API refused. */
async function EndRefusedSession(): Promise<null> {
  redirect(endSessionPath(accountTabPath('security')));
}
