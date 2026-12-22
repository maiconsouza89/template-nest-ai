import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AuthPage } from '@/features/auth/auth-page';
import { InvitationRegisterForm } from '@/features/auth/register/invitation-register-form';
import { PreviewedInvitation } from '@/features/invitations/previewed-invitation';
import { AuthFrame } from '@/features/shell/auth-frame';

export const metadata: Metadata = { title: 'Criar conta' };

// `/register?invitation=<token>`, by the rewrite of next.config.ts: the
// sign-up of `/register` stays prerendered, and works without JavaScript.
export default function InvitationRegisterPage({
  searchParams,
}: PageProps<'/register/invitation'>) {
  return (
    <AuthFrame>
      <AuthPage title="Criar conta">
        {/* Streamed: the form needs the invitation the API tells. */}
        <Suspense
          fallback={<p className="text-muted-foreground">Carregando…</p>}
        >
          <PreviewedInvitation searchParams={searchParams}>
            {({ token, preview }) => (
              <InvitationRegisterForm
                token={token}
                email={preview.email}
                organizationName={preview.organizationName}
              />
            )}
          </PreviewedInvitation>
        </Suspense>
        <noscript>
          <p>
            Para criar a conta pelo convite, ligue o JavaScript do navegador e
            abra o link de novo.
          </p>
        </noscript>
      </AuthPage>
    </AuthFrame>
  );
}
