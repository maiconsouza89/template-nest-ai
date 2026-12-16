'use server';

import { redirect } from 'next/navigation';
import { problemCode } from '@/lib/api/problems';
import { textOf } from '@/lib/form/form-data';
import { leftOrganizationPath } from '@/lib/navigation';
import { syncActiveOrganization } from '@/lib/session/active-organization';
import {
  endRefusedSession,
  getAuthenticatedApi,
} from '@/lib/session/current-user';
import { loginPath } from '@/lib/session/safe-next';
import { organizationTabPath } from '../organization';
import {
  type OrganizationActionState,
  refusedState,
} from '../organization-problems';
import { leaveOrganization } from './leave-organization.api';

/** What the dialog of leaving shows after an answer: the refusal, if any. */
export type LeaveState = OrganizationActionState<never, undefined>;

/**
 * The account leaves the organization of the dialog, and goes to the list
 * of its organizations with the notice; or the dialog shows why the API
 * refused it, as the last owner. The name is only for the notice.
 */
export async function leaveOrganizationAction(
  _previous: LeaveState,
  formData: FormData,
): Promise<LeaveState> {
  const organizationId = textOf(formData, 'organizationId');
  const name = textOf(formData, 'name');
  const page = organizationTabPath(organizationId, 'danger');

  const api = await getAuthenticatedApi();
  if (!api) redirect(loginPath(page));
  const answer = await leaveOrganization(api, organizationId);
  if (answer.status === 401) await endRefusedSession(page);
  // Not a member: it left already, as from another tab. Its page would only
  // be "not found" now.
  if (answer.ok || problemCode(answer.problem) === 'organization_not_found') {
    // It may have been the active one.
    await syncActiveOrganization();
    redirect(leftOrganizationPath(name));
  }
  return refusedState(answer.problem, undefined);
}
