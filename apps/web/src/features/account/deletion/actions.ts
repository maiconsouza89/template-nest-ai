'use server';

import { redirect } from 'next/navigation';
import { problemCode, problemMessage } from '@/lib/api/problems';
import { textOf } from '@/lib/form/form-data';
import { ACCOUNT_DELETED_LOGIN_PATH, accountTabPath } from '@/lib/navigation';
import {
  endRefusedSession,
  getAuthenticatedApi,
} from '@/lib/session/current-user';
import { loginPath } from '@/lib/session/safe-next';
import { deleteSession } from '@/lib/session/session';
import { deleteAccount } from './delete-account.api';
import {
  DELETE_ACCOUNT_MESSAGES,
  type DeleteAccountState,
} from './delete-account-state';
import { readDeletionPreview } from './read-deletion-preview.api';

const page = accountTabPath('danger');

/**
 * Deletes the account, with its password, and goes to the login with the
 * notice: the cookie of the session goes too, as in a logout. The API
 * ended every session of the account, so no logout is called. A refusal
 * stays in the dialog; a `sole_owner` shows the organizations that block
 * the deletion, read again: the API does not tell them.
 */
export async function deleteAccountAction(
  _previous: DeleteAccountState,
  formData: FormData,
): Promise<DeleteAccountState> {
  // Only what stops a call that cannot work: the password is the API's.
  const password = textOf(formData, 'password');
  if (!password) return { passwordError: DELETE_ACCOUNT_MESSAGES.missing };

  const api = await getAuthenticatedApi();
  if (!api) redirect(loginPath(page));
  const answer = await deleteAccount(api, { password });
  if (answer.status === 401) await endRefusedSession(page);
  if (answer.ok) {
    await deleteSession();
    redirect(ACCOUNT_DELETED_LOGIN_PATH);
  }
  const code = problemCode(answer.problem);
  if (code === 'invalid_password') {
    return { passwordError: DELETE_ACCOUNT_MESSAGES.invalid };
  }
  if (code === 'sole_owner') {
    const preview = await readDeletionPreview(api);
    if (preview.status === 401) await endRefusedSession(page);
    const blocking = preview.ok ? preview.data.blockingOrganizations : [];
    if (blocking.length > 0) return { blockingOrganizations: blocking };
  }
  return { formError: problemMessage(answer.problem) };
}
