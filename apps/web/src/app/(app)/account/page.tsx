import type { Metadata } from 'next';
import { AccountTab } from '@/features/account/account-tab';
import { AccountPhoto } from '@/features/account/profile/account-photo';
import { AccountProfile } from '@/features/account/profile/account-profile';
import { ProfileForm } from '@/features/account/profile/profile-form';
import { EmailVerificationStatus } from '@/features/auth/email-verification/email-verification-status';
import { InvitationAcceptedNotice } from '@/features/invitations/invitation-accepted-notice';

export const instant = false;

export const metadata: Metadata = { title: 'Sua conta' };

export default function AccountProfilePage({
  searchParams,
}: PageProps<'/account'>) {
  return (
    <AccountTab
      tab="profile"
      searchParams={searchParams}
      image={(user) => <AccountPhoto user={user} />}
      notices={
        <>
          <InvitationAcceptedNotice searchParams={searchParams} />
          <EmailVerificationStatus searchParams={searchParams} />
        </>
      }
    >
      {(user) => (
        <AccountProfile
          createdAt={user.createdAt}
          nameForm={
            // A new name is a new form: the field and Save start from it.
            <ProfileForm key={user.name} name={user.name} email={user.email} />
          }
        />
      )}
    </AccountTab>
  );
}
