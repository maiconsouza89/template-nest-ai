import type { Metadata } from 'next';
import { Suspense } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { ResetPassword } from '@/features/auth/password-reset/reset-password';

export const metadata: Metadata = { title: 'Redefinir a senha' };

export default function ResetPasswordPage({
  searchParams,
}: PageProps<'/reset-password'>) {
  return (
    <Card className="mx-auto max-w-sm">
      <CardHeader>
        <CardTitle>
          <h1>Crie uma senha nova</h1>
        </CardTitle>
        <CardDescription>
          A troca desconecta a sua conta de todos os aparelhos. Depois, entre
          com a senha nova.
        </CardDescription>
      </CardHeader>
      <CardContent>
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
      </CardContent>
    </Card>
  );
}
