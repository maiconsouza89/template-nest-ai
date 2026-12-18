import { connection } from 'next/server';
import { fetchUser } from '@/lib/session/current-user';
import { getSessionToken } from '@/lib/session/session';
import { UserMenuButton } from './user-menu-button';

/**
 * The account menu, at the bottom of the sidebar, for the account of the
 * session. Nothing without one: the pages with the shell are closed.
 */
export async function UserMenu() {
  await connection();
  const token = await getSessionToken();
  // With the API down, the menu only loses the name and the email, and
  // signing out still works. A session the API refused (401) is none: the page drops its
  // cookie.
  if (!token) return null;
  const user = await fetchUser(token).catch(() => undefined);
  if (user === null) return null;

  return (
    <UserMenuButton
      user={
        user && {
          email: user.email,
          name: user.name,
          photoUrl: user.photoUrl,
        }
      }
    />
  );
}
