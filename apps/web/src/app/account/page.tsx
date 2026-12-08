import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AccountDetails } from '@/features/account/account-details';
import { EmailVerificationStatus } from '@/features/auth/email-verification-status';

export const metadata: Metadata = { title: 'Sua conta' };

export default function AccountPage({ searchParams }: PageProps<'/account'>) {
  return (
    <div className="flex flex-col gap-4">
      {/* One boundary: the two ask for the same account, and show together. */}
      <Suspense fallback={<p className="text-muted-foreground">Carregando…</p>}>
        <EmailVerificationStatus searchParams={searchParams} />
        <AccountDetails />
      </Suspense>
    </div>
  );
}
