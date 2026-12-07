import Link from 'next/link';
import { connection } from 'next/server';
import { Button, buttonVariants } from '@/components/ui/button';
import { findCurrentUser } from '@/lib/session/current-user';
import { getSession } from '@/lib/session/session';
import { logout } from './actions';

/**
 * What the header shows about the session. With one: the email, a link to
 * the account and the button to sign out. Without one: the link to sign in.
 */
export async function UserMenu() {
  await connection();
  if (!(await getSession())) {
    return (
      <Link
        href="/login"
        className={buttonVariants({ variant: 'outline', size: 'sm' })}
      >
        Entrar
      </Link>
    );
  }

  // The header is on every page, the public ones too: with the API down or
  // refusing the token, it only loses the email, and signing out still
  // works.
  const user = await findCurrentUser().catch(() => null);
  return (
    <nav aria-label="Conta" className="flex items-center gap-3 text-sm">
      {user && <span className="text-muted-foreground">{user.email}</span>}
      <Link href="/account" className="underline-offset-4 hover:underline">
        Conta
      </Link>
      <form action={logout}>
        <Button type="submit" variant="outline" size="sm">
          Sair
        </Button>
      </form>
    </nav>
  );
}
