'use server';

import { redirect } from 'next/navigation';
import { z } from 'zod';
import { problemCode } from '@/lib/api/problems';
import { textOf } from '@/lib/form/form-data';
import { issueFieldErrors } from '@/lib/form/form-state';
import {
  actionRefusedPath,
  invitationCancelledPath,
  invitationResentPath,
  invitationSentPath,
} from '@/lib/navigation';
import {
  endRefusedSession,
  getAuthenticatedApi,
} from '@/lib/session/current-user';
import { loginPath } from '@/lib/session/safe-next';
import { type Invitation, organizationTabPath } from '../organization';
import {
  redirectIfForbidden,
  redirectToArea,
  refusedState,
} from '../organization-problems';
import type { DialogActionState } from '../organization-dialog-error';
import { cancelInvitation } from './cancel-invitation.api';
import { inviteMember } from './invite.api';
import { inviteAnswerState } from './invite-answer';
import {
  INVITE_FIELDS,
  INVITE_MESSAGES,
  type InviteFormState,
  type InviteTab,
} from './invite-form-state';
import { listInvitations } from './list-invitations.api';

// The roles one may invite as: the owner is not one.
const inviteRole = z.enum(['admin', 'member']);

// Only the shape, and what stops a call that cannot work: the rules are
// the API's, which tells the page what it refused.
const inviteSchema = z.object({
  email: z
    .string(INVITE_MESSAGES.email.missing)
    .trim()
    .min(1, INVITE_MESSAGES.email.missing)
    .pipe(z.email(INVITE_MESSAGES.email.invalid)),
  // A list of the form: anything else was not sent by it.
  role: inviteRole.catch('member'),
});

/** The tab the dialog was opened from: the tab Invitations, unless it says Members. */
const inviteTabOf = (formData: FormData): InviteTab =>
  textOf(formData, 'tab') === 'members' ? 'members' : 'invitations';

/**
 * Invites the email of the dialog to the organization, as the role chosen,
 * and shows the tab it was opened from again, with the notice. A refusal
 * stays in the dialog, with what was sent.
 */
export async function inviteAction(
  _previous: InviteFormState,
  formData: FormData,
): Promise<InviteFormState> {
  const organizationId = textOf(formData, 'organizationId');
  const tab = inviteTabOf(formData);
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

  const page = organizationTabPath(organizationId, tab);
  const api = await getAuthenticatedApi();
  if (!api) redirect(loginPath(page));
  const answer = await inviteMember(api, organizationId, email, role);
  // The call itself is the real check of the session.
  if (answer.status === 401) await endRefusedSession(page);
  if (answer.ok) {
    redirectToArea(invitationSentPath(organizationId, tab, answer.data.email));
  }
  redirectIfForbidden(organizationId, answer.problem);
  // Not read again after a failed email: that would close the dialog and
  // its error. The row of the invitation the API dropped stays until the
  // next reading.
  return inviteAnswerState(answer.problem, parsed.data);
}

/**
 * Invites `email` again as `role`, in place of its pending invitation,
 * and shows the tab Invitations again: with the notice, or with why the
 * API refused it, as there is no dialog to keep it. The arguments come
 * from the browser, so they are read as the URL is: an email that is not
 * a text, or a role the list does not offer, makes no call.
 */
export async function resendInvitationAction(
  organizationId: string,
  email: string,
  role: Invitation['role'],
): Promise<void> {
  if (typeof organizationId !== 'string' || organizationId === '') return;
  if (typeof email !== 'string' || email === '') return;
  if (!inviteRole.safeParse(role).success) return;
  const page = organizationTabPath(organizationId, 'invitations');

  const api = await getAuthenticatedApi();
  if (!api) redirect(loginPath(page));
  const answer = await inviteMember(api, organizationId, email, role);
  if (answer.status === 401) await endRefusedSession(page);
  if (answer.ok) {
    redirectToArea(invitationResentPath(organizationId, answer.data.email));
  }
  redirectIfForbidden(organizationId, answer.problem);
  redirectToArea(
    actionRefusedPath(
      organizationId,
      'invitations',
      problemCode(answer.problem),
      email,
    ),
  );
}

/**
 * Cancels the invitation of the dialog, and shows the tab Invitations
 * again with the notice of the cancel. An invitation that is gone shows
 * the tab again without it, telling so; another refusal stays in the
 * dialog. The API decides who may; the email is only for the notice.
 */
export async function cancelInvitationAction(
  _previous: DialogActionState,
  formData: FormData,
): Promise<DialogActionState> {
  const organizationId = textOf(formData, 'organizationId');
  const invitationId = textOf(formData, 'invitationId');
  const email = textOf(formData, 'email');
  const page = organizationTabPath(organizationId, 'invitations');

  const api = await getAuthenticatedApi();
  if (!api) redirect(loginPath(page));
  const answer = await cancelInvitation(api, organizationId, invitationId);
  if (answer.status === 401) await endRefusedSession(page);
  if (answer.ok) redirectToArea(invitationCancelledPath(organizationId, email));
  redirectIfForbidden(organizationId, answer.problem);
  if (problemCode(answer.problem) === 'invitation_not_found') {
    redirectToArea(
      actionRefusedPath(organizationId, 'invitations', 'invitation_not_found'),
    );
  }
  return refusedState<never, object>(answer.problem, {});
}

/** The next page of the list and the cursor of the page after it; or that it could not be read. */
export type MoreInvitations =
  { ok: true; items: Invitation[]; nextCursor: string | null } | { ok: false };

/**
 * The page of the pending invitations of the organization of
 * `organizationId` after `cursor`: the list in sight asks for it by
 * "Carregar mais". The arguments come from the browser, so they are read
 * as the URL is: a cursor that is not one makes no call.
 */
export async function loadMoreInvitationsAction(
  organizationId: string,
  cursor: string,
): Promise<MoreInvitations> {
  if (typeof organizationId !== 'string' || organizationId === '') {
    return { ok: false };
  }
  if (typeof cursor !== 'string' || cursor === '') return { ok: false };
  const path = organizationTabPath(organizationId, 'invitations');

  // The call itself is the real check of the session.
  const api = await getAuthenticatedApi();
  if (!api) redirect(loginPath(path));
  const answer = await listInvitations(api, organizationId, cursor);
  if (answer.status === 401) await endRefusedSession(path);
  // No longer a member, or no longer one who sees the invitations: the
  // tab, read again, shows the page not found.
  if (answer.status === 403 || answer.status === 404) redirect(path);
  if (!answer.ok) return { ok: false };
  const { items, nextCursor } = answer.data;
  return { ok: true, items, nextCursor };
}
