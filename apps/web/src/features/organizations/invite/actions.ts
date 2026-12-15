'use server';

import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { z } from 'zod';
import { problemCode } from '@/lib/api/problems';
import { textOf } from '@/lib/form/form-data';
import { issueFieldErrors } from '@/lib/form/form-state';
import { actionRefusedPath, invitationCancelledPath } from '@/lib/navigation';
import {
  endRefusedSession,
  getAuthenticatedApi,
} from '@/lib/session/current-user';
import { loginPath } from '@/lib/session/safe-next';
import { organizationTabPath } from '../organization';
import { redirectIfForbidden, redirectToArea } from '../organization-problems';
import { cancelInvitation } from './cancel-invitation.api';
import { inviteMember } from './invite.api';
import { inviteAnswerState } from './invite-answer';
import {
  INVITE_FIELDS,
  INVITE_MESSAGES,
  type InviteFormState,
} from './invite-form-state';

// Only the shape, and what stops a call that cannot work: the rules are
// the API's, which tells the page what it refused.
const inviteSchema = z.object({
  email: z
    .string(INVITE_MESSAGES.email.missing)
    .trim()
    .min(1, INVITE_MESSAGES.email.missing)
    .pipe(z.email(INVITE_MESSAGES.email.invalid)),
  // A list of the form: anything else was not sent by it.
  role: z.enum(['admin', 'member']).catch('member'),
});

/** Invites the email of the form to the organization, as the role chosen. */
export async function inviteAction(
  _previous: InviteFormState,
  formData: FormData,
): Promise<InviteFormState> {
  const organizationId = textOf(formData, 'organizationId');
  const parsed = inviteSchema.safeParse(Object.fromEntries(formData));
  if (!parsed.success) {
    return {
      values: {
        email: textOf(formData, 'email'),
        role: inviteSchema.shape.role.parse(textOf(formData, 'role')),
      },
      fieldErrors: issueFieldErrors(parsed.error.issues, INVITE_FIELDS),
    };
  }
  const { email, role } = parsed.data;

  const page = organizationTabPath(organizationId, 'invitations');
  const api = await getAuthenticatedApi();
  if (!api) redirect(loginPath(page));
  const answer = await inviteMember(api, organizationId, email, role);
  // The call itself is the real check of the session.
  if (answer.status === 401) await endRefusedSession(page);
  if (!answer.ok) redirectIfForbidden(organizationId, answer.problem);
  // The list of the page shows the new invitation; after a failed email,
  // the API dropped the pending invitation of the email, if any.
  if (answer.ok || problemCode(answer.problem) === 'email_delivery_failed') {
    refresh();
  }
  return inviteAnswerState(answer, parsed.data);
}

/**
 * Cancels the invitation of the confirmation, and goes back to the
 * invitations of the organization: with the notice of the cancel, or with why the API
 * refused it. The API decides who may; the email is only for the notice.
 */
export async function cancelInvitationAction(
  formData: FormData,
): Promise<void> {
  const organizationId = textOf(formData, 'organizationId');
  const invitationId = textOf(formData, 'invitationId');
  const email = textOf(formData, 'email');
  const page = organizationTabPath(organizationId, 'invitations');

  const api = await getAuthenticatedApi();
  if (!api) redirect(loginPath(page));
  const answer = await cancelInvitation(api, organizationId, invitationId);
  if (answer.status === 401) await endRefusedSession(page);
  redirectToArea(
    answer.ok
      ? invitationCancelledPath(organizationId, email)
      : actionRefusedPath(
          organizationId,
          'invitations',
          problemCode(answer.problem),
          email,
        ),
  );
}
