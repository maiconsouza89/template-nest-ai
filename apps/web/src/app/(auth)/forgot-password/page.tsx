import type { Metadata } from 'next';
import { AuthSwitch } from '@/features/auth/auth-links';
import { AuthPage } from '@/features/auth/auth-page';
import { ForgotPasswordForm } from '@/features/auth/password-reset/forgot-password-form';
import { AuthFrame } from '@/features/shell/auth-frame';

export const metadata: Metadata = { title: 'Esqueci a senha' };

export default function ForgotPasswordPage() {
  return (
    <AuthFrame aside={<AuthSwitch href="/login" label="Voltar para o login" />}>
      <AuthPage
        title="Esqueci a senha"
        description="Informe o email da sua conta. Enviamos um link para você criar uma senha nova."
      >
        <ForgotPasswordForm />
      </AuthPage>
    </AuthFrame>
  );
}
