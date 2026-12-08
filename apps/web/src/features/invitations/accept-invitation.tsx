import Link from 'next/link';
import { connection } from 'next/server';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { Button, buttonVariants } from '@/components/ui/button';
import { type SearchParams, tokenOf } from '@/lib/search-params';
import { getCurrentUser } from '@/lib/session/current-user';
import { loginPath } from '@/lib/session/safe-next';
import { getSession } from '@/lib/session/session';
import { AcceptInvitationForm } from './accept-invitation-form';
import { signOutAndContinue } from './actions';
import { invitationPath, roleLabel } from './invitation';
import { previewInvitation } from './preview-invitation';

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
  // session, `getCurrentUser()` is its real check: it renews it or goes to
  // the login, and comes back here either way.
  const session = await getSession();
  const [result, user] = await Promise.all([
    previewInvitation(token),
    session ? getCurrentUser(page) : null,
  ]);

  if (result.status === 'invalid') {
    return (
      <Alert variant="destructive">
        <AlertTitle>Este convite não vale mais</AlertTitle>
        <AlertDescription>Peça um novo a quem convidou.</AlertDescription>
      </Alert>
    );
  }
  if (result.status === 'limited') {
    return (
      <Alert variant="destructive">
        <AlertTitle>Não foi possível abrir o convite</AlertTitle>
        <AlertDescription>{result.message}</AlertDescription>
      </Alert>
    );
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
      <div className="flex flex-col gap-5">
        {invited}
        <p className="text-muted-foreground">
          Entre com a conta de {preview.email} para aceitar.
        </p>
        <Link href={login} className={buttonVariants()}>
          Entrar
        </Link>
      </div>
    );
  }

  if (user.email !== preview.email) {
    return (
      <form action={signOutAndContinue} className="flex flex-col gap-5">
        <p>
          Este convite é para {preview.email}, e você entrou como {user.email}.
        </p>
        <input type="hidden" name="token" value={token} />
        <Button type="submit" variant="outline">
          Sair e continuar
        </Button>
      </form>
    );
  }
  return (
    <div className="flex flex-col gap-5">
      {invited}
      <AcceptInvitationForm token={token} />
    </div>
  );
}
