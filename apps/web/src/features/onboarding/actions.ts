'use server';

import { cookies } from 'next/headers';
import { textOf } from '@/lib/form/form-data';
import { readActiveOrganization } from '@/lib/session/active-organization';
import {
  GETTING_STARTED_CLOSED_COOKIE,
  GETTING_STARTED_CLOSED_COOKIE_MAX_AGE,
  SESSION_COOKIE_OPTIONS,
  withClosedOrganization,
} from '@/lib/session/cookie';
import { endRefusedSession } from '@/lib/session/current-user';
import { DEFAULT_NEXT } from '@/lib/session/safe-next';

/**
 * Closes the card of the getting started in the organization of
 * `organizationId`, in this browser, when the account is its owner, and
 * writes nothing otherwise. Writing the cookie renders the page and its
 * layouts again, without the card; without JavaScript, the post of the
 * form gives the page back.
 */
export async function closeGettingStartedAction(
  formData: FormData,
): Promise<void> {
  const organizationId = textOf(formData, 'organizationId');

  const state = await readActiveOrganization();
  if (state.status === 'signed-out') await endRefusedSession(DEFAULT_NEXT);
  if (
    (state.status === 'active' || state.status === 'choose') &&
    state.organizations.some(
      ({ id, role }) => id === organizationId && role === 'owner',
    )
  ) {
    const store = await cookies();
    store.set(
      GETTING_STARTED_CLOSED_COOKIE,
      withClosedOrganization(
        store.get(GETTING_STARTED_CLOSED_COOKIE)?.value,
        organizationId,
      ),
      {
        ...SESSION_COOKIE_OPTIONS,
        maxAge: GETTING_STARTED_CLOSED_COOKIE_MAX_AGE,
      },
    );
  }
}
