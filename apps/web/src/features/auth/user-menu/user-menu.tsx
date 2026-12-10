import type { Route } from 'next';
import Link from 'next/link';
import { connection } from 'next/server';
import { Button, buttonVariants } from '@/components/ui/button';
import { fetchUser } from '@/lib/session/current-user';
import { getSessionToken } from '@/lib/session/session';
import { logout } from './actions';

// The page of the tasks comes in another delivery of the same spec
// (03-listar-tarefas): until then, the typed routes do not know the path.
const TASKS_PATH = '/tasks' as Route;

/**
 * What the header shows about the session. With one: the email, the links
 * to the organizations, to the tasks and to the account, and the button to sign out.
 * Without one: the links to sign in and to sign up.
 */
export async function UserMenu() {
  await connection();
  const token = await getSessionToken();
  // The header is on every page, the public ones too: with the API down, it
  // only loses the email, and signing out still works. A session the API
  // refused (401) is none: a closed page drops its cookie.
  const user = token && (await fetchUser(token).catch(() => undefined));
  if (!token || user === null) {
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

  return (
    <nav aria-label="Conta" className="flex items-center gap-3 text-sm">
      {user && <span className="text-muted-foreground">{user.email}</span>}
      <Link
        href="/organizations"
        className="underline-offset-4 hover:underline"
      >
        Organizações
      </Link>
      <Link href={TASKS_PATH} className="underline-offset-4 hover:underline">
        Tarefas
      </Link>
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
