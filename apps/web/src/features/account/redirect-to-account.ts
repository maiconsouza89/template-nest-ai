import 'server-only';
import type { Route } from 'next';
import { refresh } from 'next/cache';
import { redirect } from 'next/navigation';

/**
 * Goes to `path`, a tab of the account, after an action that changed what
 * the layout shows: the header of the area and the account menu of the
 * shell render again, which a redirect alone does not.
 */
export function redirectToAccount(path: Route): never {
  refresh();
  redirect(path);
}
