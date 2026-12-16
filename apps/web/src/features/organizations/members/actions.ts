'use server';

import { redirect } from 'next/navigation';
import { type Problem, problemCode } from '@/lib/api/problems';
import { textOf } from '@/lib/form/form-data';
import {
  actionRefusedPath,
  memberRemovedPath,
  roleChangedPath,
} from '@/lib/navigation';
import {
  endRefusedSession,
  getAuthenticatedApi,
} from '@/lib/session/current-user';
import { loginPath } from '@/lib/session/safe-next';
import type { Member, OrganizationRole } from '../organization';
import {
  redirectIfForbidden,
  redirectToArea,
  refusedState,
} from '../organization-problems';
import type { DialogActionState } from '../organization-dialog-error';
import { changeRole } from './change-role.api';
import { listMembers } from './list-members.api';
import { memberSearchOf, membersPath } from './member-list-query';
import { removeMember } from './remove-member.api';

/** The next page of the list and the cursor of the page after it; or that it could not be read. */
export type MoreMembers =
  { ok: true; items: Member[]; nextCursor: string | null } | { ok: false };

/**
 * The page of the members of the organization of `organizationId` with the
 * search `q`, after `cursor`: the list in sight asks for it by "Carregar
 * mais". The arguments come from the browser, so they are read as the URL
 * is: a search that is not a text is none, and a cursor that is not one
 * makes no call.
 */
export async function loadMoreMembersAction(
  organizationId: string,
  q: string | undefined,
  cursor: string,
): Promise<MoreMembers> {
  if (typeof organizationId !== 'string' || organizationId === '') {
    return { ok: false };
  }
  if (typeof cursor !== 'string' || cursor === '') return { ok: false };
  const search = memberSearchOf({ q });
  const path = membersPath(organizationId, search);

  // The call itself is the real check of the session.
  const api = await getAuthenticatedApi();
  if (!api) redirect(loginPath(path));
  const answer = await listMembers(api, organizationId, { q: search, cursor });
  if (answer.status === 401) await endRefusedSession(path);
  // No longer a member: the tab, read again, shows the page not found.
  if (answer.status === 404) redirect(path);
  if (!answer.ok) return { ok: false };
  const { items, nextCursor } = answer.data;
  return { ok: true, items, nextCursor };
}

/**
 * What a dialog of a member does with the refusal of the API: the area
 * again with the role of now, for a `forbidden`; the tab read again,
 * without the member, for one who is gone; for any other, the dialog stays
 * open with why. The page in sight no longer holds in the first two.
 */
function refusedDialog(
  organizationId: string,
  problem: Problem | undefined,
  email: string,
): DialogActionState {
  redirectIfForbidden(organizationId, problem);
  if (problemCode(problem) === 'member_not_found') {
    redirectToArea(
      actionRefusedPath(organizationId, 'members', 'member_not_found', email),
    );
  }
  return refusedState<never, object>(problem, {});
}

/**
 * Gives the member of the dialog the role of its form, and shows the tab
 * Members again with the notice of the change. The API decides who may
 * change which role, the last owner included, and validates the role; the
 * email is only for the notice.
 */
export async function changeRoleAction(
  _previous: DialogActionState,
  formData: FormData,
): Promise<DialogActionState> {
  const organizationId = textOf(formData, 'organizationId');
  const userId = textOf(formData, 'userId');
  const email = textOf(formData, 'email');
  const role = textOf(formData, 'role') as OrganizationRole;
  const page = membersPath(organizationId);

  const api = await getAuthenticatedApi();
  if (!api) redirect(loginPath(page));
  const answer = await changeRole(api, organizationId, userId, role);
  if (answer.status === 401) await endRefusedSession(page);
  // The header and the menus show the role of now: it may be the viewer's.
  if (answer.ok) redirectToArea(roleChangedPath(organizationId, email));
  return refusedDialog(organizationId, answer.problem, email);
}

/**
 * Removes the member of the dialog, and shows the tab Members again with
 * the notice of the removal. The API decides who may remove whom; the
 * email is only for the notice.
 */
export async function removeMemberAction(
  _previous: DialogActionState,
  formData: FormData,
): Promise<DialogActionState> {
  const organizationId = textOf(formData, 'organizationId');
  const userId = textOf(formData, 'userId');
  const email = textOf(formData, 'email');
  const page = membersPath(organizationId);

  const api = await getAuthenticatedApi();
  if (!api) redirect(loginPath(page));
  const answer = await removeMember(api, organizationId, userId);
  if (answer.status === 401) await endRefusedSession(page);
  if (answer.ok) redirectToArea(memberRemovedPath(organizationId, email));
  return refusedDialog(organizationId, answer.problem, email);
}
