'use server';

import { redirect } from 'next/navigation';
import { problemCode } from '@/lib/api/problems';
import { textOf } from '@/lib/form/form-data';
import { actionRefusedPath, leftOrganizationPath } from '@/lib/navigation';
import { syncActiveOrganization } from '@/lib/session/active-organization';
import {
  endRefusedSession,
  getAuthenticatedApi,
} from '@/lib/session/current-user';
import { loginPath } from '@/lib/session/safe-next';
import { organizationTabPath } from '../organization';
import { redirectToArea } from '../organization-problems';
import { leaveOrganization } from './leave-organization.api';

/**
 * The account leaves the organization of the confirmation, and goes to the
 * list of its organizations with the notice; or back to its tab Danger zone
 * with why the API refused it. The name is only for the notice.
 */
export async function leaveOrganizationAction(
  formData: FormData,
): Promise<void> {
  const organizationId = textOf(formData, 'organizationId');
  const name = textOf(formData, 'name');
  const page = organizationTabPath(organizationId, 'danger');

  const api = await getAuthenticatedApi();
  if (!api) redirect(loginPath(page));
  const answer = await leaveOrganization(api, organizationId);
  if (answer.status === 401) await endRefusedSession(page);
  const code = answer.ok ? undefined : problemCode(answer.problem);
  // Not a member: it left already, as from another tab. Its page would only
  // be "not found" now.
  if (answer.ok || code === 'organization_not_found') {
    // It may have been the active one.
    await syncActiveOrganization();
    redirect(leftOrganizationPath(name));
  }
  redirectToArea(actionRefusedPath(organizationId, 'danger', code));
}
