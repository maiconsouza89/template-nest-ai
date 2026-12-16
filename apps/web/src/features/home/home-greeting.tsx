import { redirect } from 'next/navigation';
import { connection } from 'next/server';
import { fetchUser } from '@/lib/session/current-user';
import { endSessionPath, loginPath } from '@/lib/session/safe-next';
import { getSessionToken } from '@/lib/session/session';
import { HomeGreetingView } from './home-greeting-view';

/**
 * The greeting of the home, with the name and the email of the account.
 * The check of `getCurrentUser()`, except that the API down is no error:
 * like the account menu, the home opens without them.
 */
export async function HomeGreeting() {
  await connection();
  const token = await getSessionToken();
  if (!token) redirect(loginPath('/'));

  const user = await fetchUser(token).catch(() => undefined);
  if (user === null) redirect(endSessionPath('/'));

  return <HomeGreetingView name={user?.name} email={user?.email} />;
}
