import type { Metadata } from 'next';
import { Suspense } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { VerifyEmail } from '@/features/auth/email-verification/verify-email';

export const metadata: Metadata = { title: 'Confirmar o email' };

export default function VerifyEmailPage({
  searchParams,
}: PageProps<'/verify-email'>) {
  return (
    <Card className="mx-auto max-w-sm">
      <CardHeader>
        <CardTitle>
          <h1>Confirme o email da sua conta</h1>
        </CardTitle>
        <CardDescription>
          O clique no botão confirma que o endereço é seu.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {/* Streamed, with the token of the URL: it needs JavaScript to show. */}
        <Suspense fallback={null}>
          <VerifyEmail searchParams={searchParams} />
        </Suspense>
        <noscript>
          <p>
            Para confirmar o email, ligue o JavaScript do navegador e abra o
            link de novo.
          </p>
        </noscript>
      </CardContent>
    </Card>
  );
}
