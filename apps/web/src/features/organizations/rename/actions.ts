'use server';

import { redirect } from 'next/navigation';
import { textOf } from '@/lib/form/form-data';
import {
  endRefusedSession,
  getAuthenticatedApi,
} from '@/lib/session/current-user';
import { loginPath } from '@/lib/session/safe-next';
import { organizationSavedPath } from '@/lib/navigation';
import { organizationPath } from '../organization';
import { NAME_FIELDS, NAME_MESSAGES } from '../organization-name';
import {
  redirectIfForbidden,
  redirectToArea,
  refusedState,
} from '../organization-problems';
import type { RenameFormState } from './rename-form-state';
import { renameOrganization } from './rename-organization.api';

/**
 * Renames the organization of the form, and shows its tab General again
 * with the new name and the notice that it was saved. The API decides who may: the form is only offered to whom the
 * page says may.
 */
export async function renameOrganizationAction(
  _previous: RenameFormState,
  formData: FormData,
): Promise<RenameFormState> {
  const organizationId = textOf(formData, 'organizationId');
  const name = textOf(formData, 'name');
  const values = { name };
  // Only what stops a call that cannot work: the rules are of the API.
  if (name.trim() === '') {
    return { values, fieldErrors: { name: NAME_MESSAGES.name.missing } };
  }

  const page = organizationPath(organizationId);
  const api = await getAuthenticatedApi();
  if (!api) redirect(loginPath(page));
  const answer = await renameOrganization(api, organizationId, name);
  // The call itself is the real check of the session.
  if (answer.status === 401) await endRefusedSession(page);
  if (!answer.ok) {
    redirectIfForbidden(organizationId, answer.problem);
    return refusedState(answer.problem, values, NAME_MESSAGES, NAME_FIELDS);
  }
  redirectToArea(organizationSavedPath(organizationId));
}
