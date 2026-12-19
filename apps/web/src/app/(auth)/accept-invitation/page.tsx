import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AuthPage } from '@/features/auth/auth-page';
import { AcceptInvitation } from '@/features/invitations/accept-invitation';
import { AuthFrame } from '@/features/shell/auth-frame';

export const metadata: Metadata = { title: 'Convite' };

export default function AcceptInvitationPage({
  searchParams,
}: PageProps<'/accept-invitation'>) {
  return (
    <AuthFrame>
      <AuthPage title="Convite para uma organização">
        {/* Streamed: what it shows depends on the API and the session. */}
        <Suspense
          fallback={<p className="text-muted-foreground">Carregando…</p>}
        >
          <AcceptInvitation searchParams={searchParams} />
        </Suspense>
        <noscript>
          <p>
            Para aceitar o convite, ligue o JavaScript do navegador e abra o
            link de novo.
          </p>
        </noscript>
      </AuthPage>
    </AuthFrame>
  );
}
