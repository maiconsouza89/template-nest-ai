import type { Metadata } from 'next';
import { Suspense } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { AcceptInvitation } from '@/features/invitations/accept-invitation';

export const metadata: Metadata = { title: 'Convite' };

export default function AcceptInvitationPage({
  searchParams,
}: PageProps<'/accept-invitation'>) {
  return (
    <Card className="mx-auto max-w-sm">
      <CardHeader>
        <CardTitle>
          <h1>Convite para uma organização</h1>
        </CardTitle>
      </CardHeader>
      <CardContent>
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
      </CardContent>
    </Card>
  );
}
