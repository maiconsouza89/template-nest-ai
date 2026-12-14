'use server';

import { redirect } from 'next/navigation';
import { deleteActiveOrganization } from '@/lib/session/active-organization';
import { loginPath } from '@/lib/session/safe-next';
import { signOut } from '@/lib/session/sign-out';

/**
 * Signs out: ends the session in the API and drops its cookie, whatever
 * the API answers, and the one of the active organization, then goes to the
 * login, which comes back to the home. Straight there: the redirect of a
 * Server Action to `/`, closed, would show the login at the URL of the home.
 */
export async function logout(): Promise<never> {
  await signOut();
  await deleteActiveOrganization();
  redirect(loginPath('/'));
}
