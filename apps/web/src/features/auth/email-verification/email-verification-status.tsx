import { CircleCheckIcon } from 'lucide-react';
import { connection } from 'next/server';
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert';
import { EMAIL_VERIFIED_NOTICE } from '@/lib/navigation';
import { hasNotice, type SearchParams } from '@/lib/search-params';
import { getCurrentUser } from '@/lib/session/current-user';
import { DEFAULT_NEXT } from '@/lib/session/safe-next';
import { ResendEmailVerification } from './resend-email-verification';

/**
 * What the account page tells about the email of the account: that it is
 * still to be confirmed, with the button that sends another link, or that
 * it has just been confirmed. Nothing otherwise.
 */
export async function EmailVerificationStatus({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  await connection();
  const user = await getCurrentUser(DEFAULT_NEXT);
  if (!user.emailVerified) {
    return (
      <Alert role="status">
        <AlertTitle>Confirme seu email</AlertTitle>
        <AlertDescription>
          {/* A long email breaks anywhere, not past the page on a phone. */}
          <p className="wrap-anywhere">
            Enviamos um link para {user.email}. Se ele não chegou ou venceu,
            peça outro.
          </p>
          <ResendEmailVerification />
        </AlertDescription>
      </Alert>
    );
  }
  // Only what the API confirms: the query string is anyone's to write.
  return (await hasNotice(searchParams, EMAIL_VERIFIED_NOTICE)) ? (
    <Alert role="status">
      <CircleCheckIcon />
      <AlertTitle>Email confirmado</AlertTitle>
    </Alert>
  ) : null;
}
