import { cn } from 'cn';
import Link from 'next/link';
import { connection } from 'next/server';
import { Button, buttonVariants } from '@/components/ui/button';
import { getRequestApi } from '@/lib/api/request-api';
import { invitationPath, invitationRegisterPath } from '@/lib/navigation';
import { type SearchParams, tokenOf } from '@/lib/search-params';
import { getCurrentUser } from '@/lib/session/current-user';
import { loginPath } from '@/lib/session/safe-next';
import { getSessionToken } from '@/lib/session/session';
import { AcceptInvitationForm } from './accept-invitation-form';
import { ACTION_CLASS, ACTIONS_CLASS } from './action-class';
import { signOutAndContinue } from './actions';
import { roleLabel } from './invitation';
import { InvitationUnavailable } from './invitation-unavailable';
import { previewInvitation } from './preview-invitation.api';

/**
 * The page of the link of an invitation: what it is, from the preview of
 * the API, and what to do with it, from the session. Asked on every
 * request, and it never accepts anything by itself.
 */
export async function AcceptInvitation({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  await connection();
  const token = await tokenOf(searchParams);
  const page = invitationPath(token);
  // Only the cookie: the two calls to the API below go together. With a
  // session, `getCurrentUser()` is its real check: when the API refused it,
  // it goes to the login, which comes back here.
  const session = await getSessionToken();
  const account = session ? getCurrentUser(page) : null;
  // Read only after the preview: with the API down, it throws, and the page
  // tells the invitation is unavailable instead.
  account?.catch(() => {});
  const result = await previewInvitation(await getRequestApi(), token);
  if (result.status === 'unavailable') {
    return <InvitationUnavailable result={result} href={page} />;
  }
  const user = await account;

  if (result.status !== 'pending') {
    return <InvitationUnavailable result={result} href={page} />;
  }
  const { preview } = result;

  const invited = (
    <p>
      Você foi convidado para <strong>{preview.organizationName}</strong> como{' '}
      {roleLabel(preview.role)}
    </p>
  );

  if (!user) {
    // The login comes back here, with the email of the invitation in place.
    const login = loginPath(page, { email: preview.email });
    return (
      <div className={ACTIONS_CLASS}>
        {invited}
        <p>Entre ou crie uma conta com {preview.email} para aceitar.</p>
        <div className="flex flex-col items-center gap-3">
          <Link href={login} className={cn(buttonVariants(), ACTION_CLASS)}>
            Entrar
          </Link>
          {/* Not a `<Link>`: the router of the browser would show the shell of
            `/register` it prefetched, not knowing the rewrite that serves
            `?invitation=` with another page. A document load gets it. */}
          <a
            href={invitationRegisterPath(token)}
            className={cn(buttonVariants({ variant: 'outline' }), ACTION_CLASS)}
          >
            Criar conta
          </a>
        </div>
      </div>
    );
  }

  if (user.email !== preview.email) {
    return (
      <form action={signOutAndContinue} className={ACTIONS_CLASS}>
        <p>
          Este convite é para {preview.email}, e você entrou como {user.email}.
        </p>
        <input type="hidden" name="token" value={token} />
        <Button type="submit" variant="outline" className={ACTION_CLASS}>
          Sair e continuar
        </Button>
      </form>
    );
  }
  return (
    <div className={ACTIONS_CLASS}>
      {invited}
      <AcceptInvitationForm token={token} />
    </div>
  );
}
