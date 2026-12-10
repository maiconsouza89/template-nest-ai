'use server';

import { redirect } from 'next/navigation';
import { problemMessage } from '@/lib/api/problems';
import { textOf } from '@/lib/form/form-data';
import { invitationAcceptedPath, invitationPath } from '@/lib/navigation';
import { syncActiveOrganization } from '@/lib/session/active-organization';
import {
  endRefusedSession,
  getAuthenticatedApi,
} from '@/lib/session/current-user';
import { signOut } from '@/lib/session/sign-out';
import { loginPath } from '@/lib/session/safe-next';
import type { AcceptInvitationState } from './accept-invitation-state';
import { joinOrganization } from './join-organization.api';

/**
 * Accepts the invitation of the token with the account of the session,
 * makes its organization the active one and goes to the account page, which
 * tells the organization joined. Only from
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
  const api = await getAuthenticatedApi();
  if (!api) redirect(loginPath(page));

  const answer = await joinOrganization(api, token);
  if (answer.ok) {
    await syncActiveOrganization(answer.data.id);
    redirect(invitationAcceptedPath(answer.data.id));
  }
  // The call itself is the real check of the session.
  if (answer.status === 401) await endRefusedSession(page);
  // 403 `invitation_email_mismatch`, 422 `invalid_invitation_token` or a
  // 400 on the token: the page of the link tells which.
  if ([400, 403, 422].includes(answer.status ?? 0)) redirect(page);
  return { status: 'failed', message: problemMessage(answer.problem) };
}

/**
 * Signs out, as the logout does, and goes back to the page of the link of
 * the invitation: for who opened it signed in with another account.
 */
export async function signOutAndContinue(formData: FormData): Promise<never> {
  await signOut();
  redirect(invitationPath(textOf(formData, 'token')));
}
