'use server';

import { redirect } from 'next/navigation';
import { renewSession } from '@/lib/session/renew-session';
import { signOut } from '@/lib/session/revoke-session';

/**
 * Signs out: revokes the session in the API and drops the cookie, whatever
 * the API answers, then goes to the home page.
 */
export async function logout(): Promise<never> {
  await signOut();
  redirect('/');
}

/**
 * Renews the session when its access token is due, for the header of a page
 * that does not redirect to `/session/refresh`. Never throws: with the API
 * down, the header stays as it was rendered.
 */
export async function renew(): Promise<void> {
  try {
    await renewSession();
  } catch {
    // The API did not answer: the next page or action tries again.
  }
}
