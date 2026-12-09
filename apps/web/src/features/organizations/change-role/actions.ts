'use server';

import { redirect } from 'next/navigation';
import { problemCode } from '@/lib/api/problems';
import { textOf } from '@/lib/form/form-data';
import { actionRefusedPath, roleChangedPath } from '@/lib/navigation';
import {
  endRefusedSession,
  getAuthenticatedApi,
} from '@/lib/session/current-user';
import { loginPath } from '@/lib/session/safe-next';
import { type OrganizationRole, organizationPath } from '../organization';
import { changeRole } from './change-role.api';

/**
 * Gives the member the role of the form, and goes back to the page of the
 * organization: with the notice of the change, or with why the API refused
 * it. The API decides who may change which role, the last owner included;
 * it validates the role too. The email is only for the notice.
 */
export async function changeRoleAction(formData: FormData): Promise<void> {
  const organizationId = textOf(formData, 'organizationId');
  const userId = textOf(formData, 'userId');
  const email = textOf(formData, 'email');
  const role = textOf(formData, 'role') as OrganizationRole;
  const page = organizationPath(organizationId);

  const api = await getAuthenticatedApi();
  if (!api) redirect(loginPath(page));
  const answer = await changeRole(api, organizationId, userId, role);
  if (answer.status === 401) await endRefusedSession(page);
  redirect(
    answer.ok
      ? roleChangedPath(organizationId, email)
      : actionRefusedPath(organizationId, problemCode(answer.problem), email),
  );
}
