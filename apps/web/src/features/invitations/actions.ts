'use server';

import { redirect } from 'next/navigation';
import { type Problem, problemMessage } from '@/lib/api/problems';
import { textOf } from '@/lib/form-data';
import { invitationAcceptedPath, invitationPath } from '@/lib/invitation-paths';
import {
  getAuthenticatedApi,
  redirectRefusedSession,
} from '@/lib/session/current-user';
import { renewSession } from '@/lib/session/renew-session';
import { signOut } from '@/lib/session/revoke-session';
import { loginPath } from '@/lib/session/safe-next';
import type { AcceptInvitationState } from './accept-invitation-state';

const TIMEOUT_MS = 10_000;

/**
 * Accepts the invitation of the token with the account of the session, and
 * goes to the account page, which tells the organization joined. Only from
 * the click of a button: opening the page of the link accepts nothing.
 *
 * When the API refuses it, for another email or a token no longer valid,
 * goes back to the page of the link, which tells which, from the preview
 * and the session of now.
 */
export async function acceptInvitation(
  _previous: AcceptInvitationState,
  formData: FormData,
): Promise<AcceptInvitationState> {
  const token = textOf(formData, 'token');
  const page = invitationPath(token);
  const failed = (problem?: Problem): AcceptInvitationState => ({
    status: 'failed',
    message: problemMessage(problem),
  });

  try {
    // Renewed here: the redirect of a page to renew would lose the click.
    await renewSession();
  } catch {
    // The API did not answer.
    return failed();
  }
  const api = await getAuthenticatedApi(page);
  if (!api) redirect(loginPath(page));

  let answer;
  try {
    answer = await api.POST('/api/v1/organizations/invitations/accept', {
      body: { token },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
  } catch {
    return failed();
  }
  const { data, response, error } = answer;
  if (data) redirect(invitationAcceptedPath(data.id));
  // The call itself is the real check of the session.
  if (response.status === 401) await redirectRefusedSession(page);
  // 403 `invitation_email_mismatch`, 422 `invalid_invitation_token` or a
  // 400 on the token: the page of the link tells which.
  if ([400, 403, 422].includes(response.status)) redirect(page);
  return failed(error);
}

/**
 * Signs out, as the logout does, and goes back to the page of the link of
 * the invitation: for who opened it signed in with another account.
 */
export async function signOutAndContinue(formData: FormData): Promise<never> {
  await signOut();
  redirect(invitationPath(textOf(formData, 'token')));
}
