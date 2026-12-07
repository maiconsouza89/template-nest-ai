import type { Metadata } from 'next';
import { Suspense } from 'react';
import { AccountDetails } from '@/features/account/account-details';

export const metadata: Metadata = { title: 'Sua conta' };

export default function AccountPage() {
  return (
    <Suspense fallback={<p className="text-muted-foreground">Carregando…</p>}>
      <AccountDetails />
    </Suspense>
  );
}
