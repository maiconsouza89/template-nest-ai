import { connection } from 'next/server';
import { getCurrentUser } from '@/lib/session/current-user';

/**
 * The real check of the page that creates an organization: without a
 * session the API accepts, it redirects to the login, which comes back.
 * Shows nothing.
 */
export async function CreateOrganizationSession() {
  await connection();
  await getCurrentUser('/organizations/new');
  return null;
}
