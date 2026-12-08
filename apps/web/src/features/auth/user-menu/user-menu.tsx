import Link from 'next/link';
import { connection } from 'next/server';
import { Button, buttonVariants } from '@/components/ui/button';
import { findCurrentUser } from '@/lib/session/current-user';
import { isAccessTokenDue, nowInSeconds } from '@/lib/session/renewal';
import { getSession } from '@/lib/session/session';
import { logout } from './actions';
import { SessionRenewer } from './session-renewer';

/**
 * What the header shows about the session. With one: the email, a link to
 * the account and the button to sign out. Without one: the links to sign in and to sign up.
 */
export async function UserMenu() {
  await connection();
  const session = await getSession();
  if (!session) {
    return (
      <nav aria-label="Conta" className="flex items-center gap-2">
        <Link
          href="/login"
          className={buttonVariants({ variant: 'outline', size: 'sm' })}
        >
          Entrar
        </Link>
        <Link href="/register" className={buttonVariants({ size: 'sm' })}>
          Criar conta
        </Link>
      </nav>
    );
  }

  // The header is on every page, the public ones too: with the API down or
  // refusing the token, it only loses the email, and signing out still
  // works.
  // A page cannot renew a token that is due, and a public one does not
  // redirect to what does: the browser asks for the renewal, which renders
  // the header again.
  const user = await findCurrentUser().catch(() => null);
  // Checked after it, which checks the same: never no email and no renewal.
  const renews = !user && isAccessTokenDue(session, nowInSeconds());
  return (
    <nav aria-label="Conta" className="flex items-center gap-3 text-sm">
      {renews && <SessionRenewer />}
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
