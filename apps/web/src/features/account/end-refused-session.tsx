import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { type AccountTabName, accountTabPath } from '@/lib/navigation';
import { endSessionPath } from '@/lib/session/safe-next';

/**
 * What a part of the tab `tab` renders when the API refused its session
 * since the tab checked it: the way to `/session/end`, which drops the
 * cookie and goes to the login, back to the tab. In `<Suspense>`: the
 * response already began, and a redirect there works without JavaScript
 * too.
 */
export function EndRefusedSession({ tab }: { tab: AccountTabName }) {
  return (
    <Suspense>
      <GoToSessionEnd tab={tab} />
    </Suspense>
  );
}

async function GoToSessionEnd({ tab }: { tab: AccountTabName }): Promise<null> {
  redirect(endSessionPath(accountTabPath(tab)));
}
