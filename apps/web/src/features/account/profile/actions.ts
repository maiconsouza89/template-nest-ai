'use server';

import { redirect } from 'next/navigation';
import { problemFieldErrors, problemMessage } from '@/lib/api/problems';
import { textOf } from '@/lib/form/form-data';
import { refusedMessages } from '@/lib/form/form-state';
import { accountTabPath, PROFILE_SAVED_PATH } from '@/lib/navigation';
import {
  endRefusedSession,
  getAuthenticatedApi,
} from '@/lib/session/current-user';
import { loginPath } from '@/lib/session/safe-next';
import { redirectToAccount } from '../redirect-to-account';
import {
  PROFILE_FIELDS,
  PROFILE_MESSAGES,
  type ProfileFormState,
} from './profile-form-state';
import { renameAccount } from './rename-account.api';

/**
 * Saves the name of the account, and shows the tab Profile again with the
 * new name, in its header and in the account menu, and the notice that it
 * was saved. A name of spaces alone is empty: once filled, the name does
 * not go back to empty.
 */
export async function saveProfileAction(
  _previous: ProfileFormState,
  formData: FormData,
): Promise<ProfileFormState> {
  const name = textOf(formData, 'name');
  const values = { name };
  // Only what stops a call that cannot work: the rules are of the API.
  if (name.trim() === '') {
    return { values, fieldErrors: { name: PROFILE_MESSAGES.name.missing } };
  }

  const page = accountTabPath('profile');
  const api = await getAuthenticatedApi();
  if (!api) redirect(loginPath(page));
  const answer = await renameAccount(api, name);
  // The call itself is the real check of the session.
  if (answer.status === 401) await endRefusedSession(page);
  if (!answer.ok) {
    const fieldErrors = problemFieldErrors(
      answer.problem,
      refusedMessages(PROFILE_MESSAGES),
      PROFILE_FIELDS,
    );
    return fieldErrors
      ? { values, fieldErrors }
      : { values, formError: problemMessage(answer.problem) };
  }
  redirectToAccount(PROFILE_SAVED_PATH);
}
