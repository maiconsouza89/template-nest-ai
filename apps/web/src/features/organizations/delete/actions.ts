'use server';

import { redirect } from 'next/navigation';
import { problemCode } from '@/lib/api/problems';
import { textOf } from '@/lib/form/form-data';
import { organizationDeletedPath } from '@/lib/navigation';
import { syncActiveOrganization } from '@/lib/session/active-organization';
import {
  endRefusedSession,
  getAuthenticatedApi,
} from '@/lib/session/current-user';
import { loginPath } from '@/lib/session/safe-next';
import { organizationTabPath } from '../organization';
import {
  type OrganizationActionState,
  redirectIfForbidden,
  refusedState,
} from '../organization-problems';
import { deleteOrganization } from './delete-organization.api';

/** What the dialog of the deletion shows after an answer: the refusal, if any. */
export type DeleteState = OrganizationActionState<never, undefined>;

/**
 * Deletes the organization of the dialog, and goes to the list of the
 * organizations of the account with the notice; or the dialog shows why the
 * API refused it. The dialog confirmed the name; the API does not get it,
 * and here it is only for the notice.
 */
export async function deleteOrganizationAction(
  _previous: DeleteState,
  formData: FormData,
): Promise<DeleteState> {
  const organizationId = textOf(formData, 'organizationId');
  const name = textOf(formData, 'name');
  const page = organizationTabPath(organizationId, 'danger');

  const api = await getAuthenticatedApi();
  if (!api) redirect(loginPath(page));
  const answer = await deleteOrganization(api, organizationId);
  if (answer.status === 401) await endRefusedSession(page);
  // Gone already: another owner deleted it, or the account left it. Its
  // page would only be "not found" now.
  if (answer.ok || problemCode(answer.problem) === 'organization_not_found') {
    // It may have been the active one.
    await syncActiveOrganization();
    redirect(organizationDeletedPath(name));
  }
  redirectIfForbidden(organizationId, answer.problem);
  return refusedState(answer.problem, undefined);
}
