import { connection } from 'next/server';
import { fetchUser } from '@/lib/session/current-user';
import { getSessionToken } from '@/lib/session/session';
import { AccountHeader } from './account-header';
import { AccountTabs } from './account-tabs';

/**
 * The area of the account: its header and its tabs around the page of the
 * tab. Without a session, with one the API refused or with the API down,
 * only the page, which goes to the login or tells why.
 */
export async function AccountArea({ children }: { children: React.ReactNode }) {
  await connection();
  const token = await getSessionToken();
  const user = token ? await fetchUser(token).catch(() => null) : null;
  if (!user) return children;
  return (
    <div className="flex flex-col gap-6">
      <AccountHeader user={user} />
      <AccountTabs />
      {children}
    </div>
  );
}
