import type { Metadata } from 'next';
import { AccountTab } from '@/features/account/account-tab';

export const instant = false;

export const metadata: Metadata = { title: 'Sua conta' };

export default function AccountSecurityPage({
  searchParams,
}: PageProps<'/account/security'>) {
  return <AccountTab tab="security" searchParams={searchParams} />;
}
