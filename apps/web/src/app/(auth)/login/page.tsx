import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AuthSwitch } from '@/features/auth/auth-links';
import { AuthPage } from '@/features/auth/auth-page';
import { LoginForm } from '@/features/auth/login/login-form';
import { LoginNotice } from '@/features/auth/login/login-notice';
import { AuthFrame } from '@/features/shell/auth-frame';

export const metadata: Metadata = { title: 'Entrar' };

export default function LoginPage({ searchParams }: PageProps<'/login'>) {
  return (
    <AuthFrame
      aside={
        <AuthSwitch
          question="Não tem conta?"
          href="/register"
          label="Criar conta"
        />
      }
    >
      <AuthPage
        title="Entrar"
        description="Use o email e a senha da sua conta."
      >
        {/* Reads the query string: the form stays in the prerendered page. */}
        <Suspense fallback={null}>
          <LoginNotice searchParams={searchParams} />
        </Suspense>
        <LoginForm />
      </AuthPage>
    </AuthFrame>
  );
}
