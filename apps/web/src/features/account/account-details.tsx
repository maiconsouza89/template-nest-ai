import { connection } from 'next/server';
import { getCurrentUser } from '@/lib/session/current-user';
import { AccountDetailsView } from './account-details-view';

export async function AccountDetails() {
  await connection();
  // The real check of the page: without a session the API accepts, this
  // redirects to the login.
  const user = await getCurrentUser('/account');
  return <AccountDetailsView user={user} />;
}
