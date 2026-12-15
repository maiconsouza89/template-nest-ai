import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AccountDetails } from '@/features/account/account-details';
import { EmailVerificationStatus } from '@/features/auth/email-verification/email-verification-status';
import { InvitationAcceptedNotice } from '@/features/invitations/invitation-accepted-notice';

export const metadata: Metadata = { title: 'Sua conta' };

export default function AccountPage({ searchParams }: PageProps<'/account'>) {
  return (
    <div className="flex flex-col gap-4">
      {/* One boundary: they ask for the same account, and show together. */}
      <Suspense fallback={<p className="text-muted-foreground">Carregando…</p>}>
        <InvitationAcceptedNotice searchParams={searchParams} />
        <EmailVerificationStatus searchParams={searchParams} />
        <AccountDetails />
      </Suspense>
    </div>
  );
}
