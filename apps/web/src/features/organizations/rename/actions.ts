'use server';

import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { textOf } from '@/lib/form/form-data';
import {
  endRefusedSession,
  getAuthenticatedApi,
} from '@/lib/session/current-user';
import { loginPath } from '@/lib/session/safe-next';
import { organizationPath } from '../organization';
import { redirectIfForbidden, refusedState } from '../organization-problems';
import {
  RENAME_FIELDS,
  RENAME_MESSAGES,
  RENAMED,
  type RenameFormState,
} from './rename-form-state';
import { renameOrganization } from './rename-organization.api';

/**
 * Renames the organization of the form, and shows the page again with the
 * new name. The API decides who may: the form is only offered to whom the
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
    return { values, fieldErrors: { name: RENAME_MESSAGES.name.missing } };
  }

  const page = organizationPath(organizationId);
  const api = await getAuthenticatedApi();
  if (!api) redirect(loginPath(page));
  const answer = await renameOrganization(api, organizationId, name);
  // The call itself is the real check of the session.
  if (answer.status === 401) await endRefusedSession(page);
  if (!answer.ok) {
    redirectIfForbidden(organizationId, answer.problem);
    return refusedState(answer.problem, values, RENAME_MESSAGES, RENAME_FIELDS);
  }
  refresh();
  return { values: { name: answer.data.name }, success: RENAMED };
}
