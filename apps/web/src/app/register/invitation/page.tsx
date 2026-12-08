import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { InvitationRegisterForm } from '@/features/auth/register/invitation-register-form';
import { PreviewedInvitation } from '@/features/invitations/previewed-invitation';

export const metadata: Metadata = { title: 'Criar conta' };

// `/register?invitation=<token>`, by the rewrite of next.config.ts: the
// sign-up of `/register` stays prerendered, and works without JavaScript.
export default function InvitationRegisterPage({
  searchParams,
}: PageProps<'/register/invitation'>) {
  return (
    <Card className="mx-auto max-w-sm">
      <CardHeader>
        <CardTitle>
          <h1>Criar conta</h1>
        </CardTitle>
      </CardHeader>
      <CardContent>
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
      </CardContent>
    </Card>
  );
}
