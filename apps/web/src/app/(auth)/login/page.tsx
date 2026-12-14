import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AuthLink, AuthLinks } from '@/features/auth/auth-links';
import { AuthPage } from '@/features/auth/auth-page';
import { LoginForm } from '@/features/auth/login/login-form';
import { LoginNotice } from '@/features/auth/login/login-notice';

export const metadata: Metadata = { title: 'Entrar' };

export default function LoginPage({ searchParams }: PageProps<'/login'>) {
  return (
    <AuthPage title="Entrar" description="Use o email e a senha da sua conta.">
      {/* Reads the query string: the form stays in the prerendered page. */}
      <Suspense fallback={null}>
        <LoginNotice searchParams={searchParams} />
      </Suspense>
      <LoginForm />
      <AuthLinks>
        <AuthLink href="/forgot-password">Esqueci a senha</AuthLink>
        <AuthLink href="/register">Não tem conta? Criar conta</AuthLink>
      </AuthLinks>
    </AuthPage>
  );
}
