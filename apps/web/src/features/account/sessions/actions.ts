'use server';

import { redirect } from 'next/navigation';
import { GENERIC_ERROR, problemCode, problemMessage } from '@/lib/api/problems';
import { textOf } from '@/lib/form/form-data';
import {
  accountTabPath,
  OTHER_SESSIONS_ENDED_PATH,
  SESSION_ENDED_PATH,
} from '@/lib/navigation';
import {
  endRefusedSession,
  getAuthenticatedApi,
} from '@/lib/session/current-user';
import { loginPath } from '@/lib/session/safe-next';
import type { AccountDialogState } from '../account-dialog-error';
import { redirectToAccount } from '../redirect-to-account';
import { endOtherSessions } from './end-other-sessions.api';
import { endSession } from './end-session.api';

const page = accountTabPath('security');

/** What may be a session id in a path: no `/`, no `.`, never empty. */
const SESSION_ID = /^[\w-]+$/;

/**
 * Ends the session of the `sessionId` of the dialog, of another browser,
 * and shows the tab Security again with the notice. One that already ended
 * tells the same: what was asked holds. Another refusal stays in the
 * dialog.
 */
export async function endSessionAction(
  _previous: AccountDialogState,
  formData: FormData,
): Promise<AccountDialogState> {
  // Opaque to the web: the API says whether it is a session of the
  // account. Only one that stays a segment of the path goes: an empty one,
  // or a `..`, would make the route another.
  const sessionId = textOf(formData, 'sessionId');
  if (!SESSION_ID.test(sessionId)) return { formError: GENERIC_ERROR };
  const api = await getAuthenticatedApi();
  if (!api) redirect(loginPath(page));
  const answer = await endSession(api, sessionId);
  if (answer.status === 401) await endRefusedSession(page);
  if (answer.ok || problemCode(answer.problem) === 'session_not_found') {
    redirectToAccount(SESSION_ENDED_PATH);
  }
  return { formError: problemMessage(answer.problem) };
}

/**
 * Ends every session of the account but this one, and shows the tab
 * Security again with the notice. A refusal stays in the dialog.
 */
export async function endOtherSessionsAction(): Promise<AccountDialogState> {
  const api = await getAuthenticatedApi();
  if (!api) redirect(loginPath(page));
  const answer = await endOtherSessions(api);
  if (answer.status === 401) await endRefusedSession(page);
  if (answer.ok) redirectToAccount(OTHER_SESSIONS_ENDED_PATH);
  return { formError: problemMessage(answer.problem) };
}
