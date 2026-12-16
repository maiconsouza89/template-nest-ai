import type { Metadata } from 'next';
import { AccountTab } from '@/features/account/account-tab';
import { ChangePasswordForm } from '@/features/account/password/change-password-form';
import { AccountSessions } from '@/features/account/sessions/account-sessions';

export const instant = false;

export const metadata: Metadata = { title: 'Sua conta' };

export default function AccountSecurityPage({
  searchParams,
}: PageProps<'/account/security'>) {
  return (
    <AccountTab tab="security" searchParams={searchParams}>
      {() => (
        <>
          <ChangePasswordForm />
          <AccountSessions />
        </>
      )}
    </AccountTab>
  );
}
