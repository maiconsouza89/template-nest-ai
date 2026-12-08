import type { Metadata } from 'next';
import { Suspense } from 'react';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { LoginForm } from '@/features/auth/login-form';
import { RegisteredNotice } from '@/features/auth/registered-notice';

export const metadata: Metadata = { title: 'Entrar' };

export default function LoginPage({ searchParams }: PageProps<'/login'>) {
  return (
    <div className="mx-auto flex max-w-sm flex-col gap-4">
      {/* Reads the query string: the form stays in the prerendered page. */}
      <Suspense fallback={null}>
        <RegisteredNotice searchParams={searchParams} />
      </Suspense>
      <Card>
        <CardHeader>
          <CardTitle>
            <h1>Entrar</h1>
          </CardTitle>
          <CardDescription>Use o email e a senha da sua conta.</CardDescription>
        </CardHeader>
        <CardContent>
          <LoginForm />
        </CardContent>
      </Card>
    </div>
  );
}
