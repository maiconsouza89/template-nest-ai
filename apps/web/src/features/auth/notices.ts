import type { Route } from 'next';

// A success that changes the page is told in the page it goes to: the
// redirect carries which one in the query string, as `?notice=<name>`.
export const REGISTERED_NOTICE = 'registered';
export const EMAIL_VERIFIED_NOTICE = 'email-verified';
export const PASSWORD_RESET_NOTICE = 'password-reset';

/** The login, telling the account was created and has to sign in. */
export const REGISTERED_LOGIN_PATH =
  `/login?notice=${REGISTERED_NOTICE}` as Route;

/** The login, telling the password was changed and has to sign in. */
export const PASSWORD_RESET_LOGIN_PATH =
  `/login?notice=${PASSWORD_RESET_NOTICE}` as Route;

/** The account, telling its email was confirmed. */
export const EMAIL_VERIFIED_ACCOUNT_PATH =
  `/account?notice=${EMAIL_VERIFIED_NOTICE}` as Route;
