'use server';

import { redirect } from 'next/navigation';
import { problemCode } from '@/lib/api/problems';
import { textOf } from '@/lib/form/form-data';
import { actionRefusedPath, ownershipTransferredPath } from '@/lib/navigation';
import {
  endRefusedSession,
  getAuthenticatedApi,
} from '@/lib/session/current-user';
import { loginPath } from '@/lib/session/safe-next';
import { organizationTabPath } from '../organization';
import {
  type OrganizationActionState,
  redirectIfForbidden,
  redirectToArea,
  refusedState,
} from '../organization-problems';
import { candidateEmailField } from './transfer-form';
import { transferOwnership } from './transfer-ownership.api';

/** What the dialog of the transfer shows after an answer: the refusal, if any. */
export type TransferState = OrganizationActionState<never, undefined>;

/**
 * Transfers the ownership of the organization of the dialog to the member
 * chosen, and goes back to the tab Danger zone with the notice, the account
 * now an admin; or with why the API refused it, when the candidates of the
 * page changed; or the dialog shows the refusal. The email is only for the
 * notice.
 */
export async function transferOwnershipAction(
  _previous: TransferState,
  formData: FormData,
): Promise<TransferState> {
  const organizationId = textOf(formData, 'organizationId');
  const userId = textOf(formData, 'userId');
  const email = textOf(formData, candidateEmailField(userId));
  const page = organizationTabPath(organizationId, 'danger');

  const api = await getAuthenticatedApi();
  if (!api) redirect(loginPath(page));
  const answer = await transferOwnership(api, organizationId, userId);
  if (answer.status === 401) await endRefusedSession(page);
  // The role of the account changed: the header and the tabs show it.
  if (answer.ok)
    redirectToArea(ownershipTransferredPath(organizationId, email));
  redirectIfForbidden(organizationId, answer.problem);
  const code = problemCode(answer.problem);
  // The member left, or became an owner, since the page opened: the tab
  // shows the candidates of now.
  if (code === 'member_not_found' || code === 'already_owner') {
    redirectToArea(actionRefusedPath(organizationId, 'danger', code, email));
  }
  return refusedState(answer.problem, undefined);
}
