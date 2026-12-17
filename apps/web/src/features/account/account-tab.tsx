import { connection } from 'next/server';
import { Suspense } from 'react';
import { type AccountTabName, accountTabPath } from '@/lib/navigation';
import type { SearchParams } from '@/lib/search-params';
import {
  type CurrentUser,
  fetchUser,
  getCurrentUser,
} from '@/lib/session/current-user';
import { getSessionToken } from '@/lib/session/session';
import { AccountNoScript } from './account-no-script';
import { AccountNotice } from './account-notice';

interface AccountTabProps {
  tab: AccountTabName;
  searchParams: SearchParams;
  /** What other features tell at the top of the tab, as the page composes it. */
  notices?: React.ReactNode;
  /** The content of the tab, for the account the API gave. */
  children?: (user: CurrentUser) => React.ReactNode;
}

/**
 * The page of the tab `tab` of the account, asked to the API on every
 * request: its notice, the ones of `notices`, what it says without
 * JavaScript in the tabs with dialogs, and what `children` makes of the
 * account.
 */
export async function AccountTab({
  tab,
  searchParams,
  notices,
  children,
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
      <Suspense>
        <GoToLogin next={accountTabPath(tab)} />
      </Suspense>
    );
  }
  return (
    <div className="flex flex-col gap-6">
      <AccountNotice searchParams={searchParams} />
      {notices}
      {/* The tab Profile has no dialog: its form works without it. */}
      {tab !== 'profile' && <AccountNoScript />}
      {children?.(user)}
    </div>
  );
}

/** Goes to the login, or drops a session the API refused first. */
async function GoToLogin({ next }: { next: string }) {
  await getCurrentUser(next);
  return null;
}
