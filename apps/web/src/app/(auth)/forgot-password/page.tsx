import type { Metadata } from 'next';
import { AuthLink, AuthLinks } from '@/features/auth/auth-links';
import { AuthPage } from '@/features/auth/auth-page';
import { ForgotPasswordForm } from '@/features/auth/password-reset/forgot-password-form';

export const metadata: Metadata = { title: 'Esqueci a senha' };

export default function ForgotPasswordPage() {
  return (
    <AuthPage
      title="Esqueci a senha"
      description="Informe o email da sua conta. Enviamos um link para você criar uma senha nova."
    >
      <ForgotPasswordForm />
      <AuthLinks>
        <AuthLink href="/login">Voltar para o login</AuthLink>
      </AuthLinks>
    </AuthPage>
  );
}
