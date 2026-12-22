import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AuthPage } from '@/features/auth/auth-page';
import { VerifyEmail } from '@/features/auth/email-verification/verify-email';
import { AuthFrame } from '@/features/shell/auth-frame';

export const metadata: Metadata = { title: 'Confirmar o email' };

export default function VerifyEmailPage({
  searchParams,
}: PageProps<'/verify-email'>) {
  return (
    <AuthFrame>
      <AuthPage
        title="Confirme o email da sua conta"
        description="O clique no botão confirma que o endereço é seu."
      >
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
      </AuthPage>
    </AuthFrame>
  );
}
