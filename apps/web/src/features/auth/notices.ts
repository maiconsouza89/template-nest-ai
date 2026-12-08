import type { Route } from 'next';

// A success that changes the page is told in the page it goes to: the
// redirect carries which one in the query string, as `?notice=<name>`.
export const REGISTERED_NOTICE = 'registered';
export const EMAIL_VERIFIED_NOTICE = 'email-verified';

/** The login, telling the account was created and has to sign in. */
export const REGISTERED_LOGIN_PATH =
  `/login?notice=${REGISTERED_NOTICE}` as Route;

/** The account, telling its email was confirmed. */
export const EMAIL_VERIFIED_ACCOUNT_PATH =
  `/account?notice=${EMAIL_VERIFIED_NOTICE}` as Route;

/** The `searchParams` of a page, as Next gives them to it. */
export type SearchParams = Promise<
  Record<string, string | string[] | undefined>
>;

/** Whether the page was reached with `notice`, one of the names above. */
export const hasNotice = async (searchParams: SearchParams, notice: string) =>
  (await searchParams).notice === notice;
