import { connection } from 'next/server';
import { Suspense } from 'react';
import { PageBar } from '@/components/layout/page-bar';
import { PageBody } from '@/components/layout/page-body';
import { type AccountTabName, accountTabPath } from '@/lib/navigation';
import type { SearchParams } from '@/lib/search-params';
import {
  type CurrentUser,
  fetchUser,
  getCurrentUser,
} from '@/lib/session/current-user';
import { getSessionToken } from '@/lib/session/session';
import { AccountHeader } from './account-header';
import { AccountNoScript } from './account-no-script';
import { AccountNotice } from './account-notice';
import { ACCOUNT_TAB_LABELS, AccountTabs } from './account-tabs';

interface AccountTabProps {
  tab: AccountTabName;
  searchParams: SearchParams;
  /** What other features tell at the top of the tab, as the page composes it. */
  notices?: React.ReactNode;
  /** The content of the tab, for the account the API gave. */
  children?: (user: CurrentUser) => React.ReactNode;
  /**
   * The block of the photo of the header, for the account the API gave, in
   * the tab that changes it; without, the avatar alone.
   */
  image?: (user: CurrentUser) => React.ReactNode;
}

/**
 * The page of the tab `tab` of the account, asked to the API on every
 * request: the bar of the page, with the breadcrumb, and, as narrow as a
 * form, the header and the tabs of the area, its notice, the ones of
 * `notices`, what it says without JavaScript in the tabs with dialogs, and
 * what `children` makes of the account.
 */
export async function AccountTab({
  tab,
  searchParams,
  notices,
  children,
  image,
}: AccountTabProps) {
  await connection();
  const token = await getSessionToken();
  const user = token && (await fetchUser(token));
  if (!user) {
    // The real check of the page: without a session, or with one the API
    // refused, it goes to the login, back to the tab. In `<Suspense>`: the
    // response already began, and a redirect there works without
    // JavaScript too.
    return (
      <>
        <PageBar crumbs={[{ label: 'Conta' }]} />
        <PageBody width="form">
          <Suspense>
            <GoToLogin next={accountTabPath(tab)} />
          </Suspense>
        </PageBody>
      </>
    );
  }
  return (
    <>
      <PageBar
        crumbs={[
          { label: 'Conta', href: accountTabPath('profile') },
          { label: ACCOUNT_TAB_LABELS[tab] },
        ]}
      />
      <PageBody width="form">
        <AccountHeader user={user} image={image?.(user)} />
        <AccountTabs current={tab} />
        <AccountNotice searchParams={searchParams} />
        {notices}
        {/* The tab Profile has no dialog: its form works without it. */}
        {tab !== 'profile' && <AccountNoScript />}
        {children?.(user)}
      </PageBody>
    </>
  );
}

/** Goes to the login, or drops a session the API refused first. */
async function GoToLogin({ next }: { next: string }) {
  await getCurrentUser(next);
  return null;
}
