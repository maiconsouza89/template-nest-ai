'use server';

import { redirect } from 'next/navigation';
import { signOut } from '@/lib/session/sign-out';

/**
 * Signs out: ends the session in the API and drops the cookie, whatever
 * the API answers, then goes to the home page.
 */
export async function logout(): Promise<never> {
  await signOut();
  redirect('/');
}
