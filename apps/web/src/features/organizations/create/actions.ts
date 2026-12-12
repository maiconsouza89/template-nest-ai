'use server';

import { redirect } from 'next/navigation';
import { textOf } from '@/lib/form/form-data';
import { organizationCreatedPath } from '@/lib/navigation';
import { syncActiveOrganization } from '@/lib/session/active-organization';
import {
  endRefusedSession,
  getAuthenticatedApi,
} from '@/lib/session/current-user';
import { loginPath } from '@/lib/session/safe-next';
import { NAME_FIELDS, NAME_MESSAGES } from '../organization-name';
import { refusedState } from '../organization-problems';
import { CREATE_PROBLEMS, type CreateFormState } from './create-form-state';
import { createOrganization } from './create-organization.api';

const PAGE = '/organizations/new';

/**
 * Creates an organization of the name of the form, with the account as its
 * owner, makes it the active one and goes to its page, telling it was
 * created.
 */
export async function createOrganizationAction(
  _previous: CreateFormState,
  formData: FormData,
): Promise<CreateFormState> {
  const name = textOf(formData, 'name');
  const values = { name };
  // Only what stops a call that cannot work: the rules are of the API.
  if (name.trim() === '') {
    return { values, fieldErrors: { name: NAME_MESSAGES.name.missing } };
  }

  const api = await getAuthenticatedApi();
  if (!api) redirect(loginPath(PAGE));
  const answer = await createOrganization(api, name);
  // The call itself is the real check of the session.
  if (answer.status === 401) await endRefusedSession(PAGE);
  if (!answer.ok) {
    return refusedState(
      answer.problem,
      values,
      NAME_MESSAGES,
      NAME_FIELDS,
      CREATE_PROBLEMS,
    );
  }
  await syncActiveOrganization(answer.data.id);
  redirect(organizationCreatedPath(answer.data.id, answer.data.name));
}
