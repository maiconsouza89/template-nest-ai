'use server';

import { redirect } from 'next/navigation';
import { problemCode } from '@/lib/api/problems';
import { textOf } from '@/lib/form/form-data';
import { actionRefusedPath, memberRemovedPath } from '@/lib/navigation';
import {
  endRefusedSession,
  getAuthenticatedApi,
} from '@/lib/session/current-user';
import { loginPath } from '@/lib/session/safe-next';
import { organizationPath } from '../organization';
import { removeMember } from './remove-member.api';

/**
 * Removes the member of the confirmation, and goes back to the page of the
 * organization: with the notice of the removal, or with why the API refused
 * it. The API decides who may remove whom; the email is only for the notice.
 */
export async function removeMemberAction(formData: FormData): Promise<void> {
  const organizationId = textOf(formData, 'organizationId');
  const userId = textOf(formData, 'userId');
  const email = textOf(formData, 'email');
  const page = organizationPath(organizationId);

  const api = await getAuthenticatedApi();
  if (!api) redirect(loginPath(page));
  const answer = await removeMember(api, organizationId, userId);
  if (answer.status === 401) await endRefusedSession(page);
  redirect(
    answer.ok
      ? memberRemovedPath(organizationId, email)
      : actionRefusedPath(organizationId, problemCode(answer.problem), email),
  );
}
