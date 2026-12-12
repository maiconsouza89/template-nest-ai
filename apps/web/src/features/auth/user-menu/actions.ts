'use server';

import { redirect } from 'next/navigation';
import { deleteActiveOrganization } from '@/lib/session/active-organization';
import { signOut } from '@/lib/session/sign-out';

/**
 * Signs out: ends the session in the API and drops its cookie, whatever
 * the API answers, and the one of the active organization, then goes to the
 * home page.
 */
export async function logout(): Promise<never> {
  await signOut();
  await deleteActiveOrganization();
  redirect('/');
}
