import type { Metadata } from 'next';
import Link from 'next/link';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { ForgotPasswordForm } from '@/features/auth/password-reset/forgot-password-form';

export const metadata: Metadata = { title: 'Esqueci a senha' };

export default function ForgotPasswordPage() {
  return (
    <Card className="mx-auto max-w-sm">
      <CardHeader>
        <CardTitle>
          <h1>Esqueci a senha</h1>
        </CardTitle>
        <CardDescription>
          Informe o email da sua conta. Enviamos um link para você criar uma
          senha nova.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ForgotPasswordForm />
      </CardContent>
      <CardFooter>
        <Link href="/login" className="text-sm underline underline-offset-4">
          Voltar para o login
        </Link>
      </CardFooter>
    </Card>
  );
}
