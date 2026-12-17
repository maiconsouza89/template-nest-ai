import type { Metadata } from 'next';
import { AccountTab } from '@/features/account/account-tab';
import { AccountDanger } from '@/features/account/deletion/account-danger';

export const instant = false;

export const metadata: Metadata = { title: 'Sua conta' };

export default function AccountDangerZonePage({
  searchParams,
}: PageProps<'/account/danger'>) {
  return (
    <AccountTab tab="danger" searchParams={searchParams}>
      {() => <AccountDanger />}
    </AccountTab>
  );
}
