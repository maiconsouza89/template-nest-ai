import type { Metadata } from 'next';
import { AuthLink, AuthLinks } from '@/features/auth/auth-links';
import { AuthPage } from '@/features/auth/auth-page';
import { RegisterForm } from '@/features/auth/register/register-form';

export const metadata: Metadata = { title: 'Criar conta' };

export default function RegisterPage() {
  return (
    <AuthPage
      title="Criar conta"
      description="Você entra em seguida, e confirma o email pelo link que enviamos."
    >
      <RegisterForm />
      <AuthLinks>
        <AuthLink href="/login">Já tem conta? Entrar</AuthLink>
      </AuthLinks>
    </AuthPage>
  );
}
