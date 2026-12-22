import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AuthPage } from '@/features/auth/auth-page';
import { ResetPassword } from '@/features/auth/password-reset/reset-password';
import { AuthFrame } from '@/features/shell/auth-frame';

export const metadata: Metadata = { title: 'Redefinir a senha' };

export default function ResetPasswordPage({
  searchParams,
}: PageProps<'/reset-password'>) {
  return (
    <AuthFrame>
      <AuthPage
        title="Crie uma senha nova"
        description="A troca desconecta a sua conta de todos os aparelhos. Depois, entre com a senha nova."
      >
        {/* Streamed, with the token of the URL: it needs JavaScript to show. */}
        <Suspense fallback={null}>
          <ResetPassword searchParams={searchParams} />
        </Suspense>
        <noscript>
          <p>
            Para trocar a senha, ligue o JavaScript do navegador e abra o link
            de novo.
          </p>
        </noscript>
      </AuthPage>
    </AuthFrame>
  );
}
