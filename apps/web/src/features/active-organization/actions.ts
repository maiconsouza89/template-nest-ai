'use server';

import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';
import { textOf } from '@/lib/form/form-data';
import {
  readActiveOrganization,
  writeActiveOrganization,
} from '@/lib/session/active-organization';
import { endRefusedSession } from '@/lib/session/current-user';
import { DEFAULT_NEXT, safeNext } from '@/lib/session/safe-next';

/**
 * Makes the organization of `organizationId` the active one, when the
 * account is a member of it, and writes nothing otherwise. Then renders the
 * page again, or goes to `redirectTo`, when it comes and is a path of the
 * web.
 */
export async function chooseOrganizationAction(
  formData: FormData,
): Promise<void> {
  const organizationId = textOf(formData, 'organizationId');
  const redirectTo = textOf(formData, 'redirectTo');
  const destination =
    redirectTo && safeNext(redirectTo) === redirectTo ? redirectTo : undefined;

  const state = await readActiveOrganization();
  if (state.status === 'signed-out') {
    await endRefusedSession(destination ?? DEFAULT_NEXT);
  }
  if (
    (state.status === 'active' || state.status === 'choose') &&
    state.organizations.some(({ id }) => id === organizationId)
  ) {
    await writeActiveOrganization(organizationId);
  }

  if (destination) redirect(destination);
  refresh();
}
