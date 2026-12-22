import type { Metadata } from 'next';
import { AuthSwitch } from '@/features/auth/auth-links';
import { AuthPage } from '@/features/auth/auth-page';
import { RegisterForm } from '@/features/auth/register/register-form';
import { AuthFrame } from '@/features/shell/auth-frame';

export const metadata: Metadata = { title: 'Criar conta' };

export default function RegisterPage() {
  return (
    <AuthFrame
      aside={
        <AuthSwitch question="Já tem conta?" href="/login" label="Entrar" />
      }
    >
      <AuthPage
        title="Criar conta"
        description="Você entra em seguida, e confirma o email pelo link que enviamos."
      >
        <RegisterForm />
      </AuthPage>
    </AuthFrame>
  );
}
