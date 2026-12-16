import type { Metadata } from 'next';
import { AccountTab } from '@/features/account/account-tab';

export const instant = false;

export const metadata: Metadata = { title: 'Sua conta' };

export default function AccountDangerZonePage({
  searchParams,
}: PageProps<'/account/danger'>) {
  return <AccountTab tab="danger" searchParams={searchParams} />;
}
